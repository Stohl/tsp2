/**
 * Tecken för tecken: en berättelse delas i block (en svensk översättning i taget). Varje block visas som en rad med
 * tecknen i den ordning de tecknas. Några tecken blir luckor som fylls i med ordbrickor; bokstaveringar visas som
 * rutor som kan visas.
 *
 * Korpusens glosor tolkas till vanlig svenska så att man aldrig behöver kunna notationen:
 *   PEK, POSS, PRO1 …        → (pekar)
 *   BY@b                      → bokstaverar B-Y
 *   …@p, FORM(…)+…, A+B       → (beskriver)
 *   GEST…, …@g                → (gest)
 *   FÅR(V)^POJKE              → FÅR + POJKE (sammansättning)
 *   LÅTA-VARA                 → LÅTA VARA
 *   FUT-NEG, PERF …           → SKA INTE, HAR GJORT … (se GRAMMAR_GLOSSES)
 * Handformen i parentes tas bort. Rena hjälpglosor (wtyp:, mtyp:, GLOSA:(?)) visas inte.
 *
 * Allt är rena funktioner så att det går att testa.
 */
import type { Story, StoryTranscript, Word } from '../data/types';
import { isSmallWord } from './cloze';
import { shuffle, type Rng } from './random';

export type SignKind = 'word' | 'point' | 'spell' | 'depict' | 'gesture' | 'unclear';

export interface Sign {
  start: number;
  end: number;
  kind: SignKind;
  /** Det som visas, t.ex. "VARG", "FÅR + POJKE", "(pekar)" eller bokstäverna "BY" för en bokstavering */
  text: string;
  /** Korpusens glosa, när den skiljer sig mycket från det som visas (t.ex. FUT-NEG för SKA INTE) */
  gloss?: string;
  /** Tecknet i lexikonet, om glosan går att koppla till ett ord */
  wordId?: string;
  /** Kan bli en lucka */
  askable: boolean;
}

export interface SignBlock {
  start: number;
  end: number;
  /** Den svenska översättningen */
  translation: string;
  signs: Sign[];
}

export interface SignGap {
  /** Index i blockets `signs` */
  sign: number;
  answer: string;
}

export interface SignRound {
  gaps: SignGap[];
  /** Rätta och felaktiga brickor i slumpad ordning */
  chips: string[];
}

export type TextLookup = (text: string) => Word[] | undefined;

/**
 * Grammatiska glosor som inte heter som ett ord. Betydelse och lexikon-id är kontrollerade mot
 * Teckenspråkslexikonets uppgift "Glosa i STS-korpus" på respektive teckens sida.
 */
export const GRAMMAR_GLOSSES: Record<string, { text: string; ids: string[] }> = {
  'FUT-NEG': { text: 'SKA INTE', ids: ['00164'] },
  'PERF-NEG': { text: 'HAR INTE', ids: ['05071', '00064'] },
  PERF: { text: 'HAR GJORT', ids: ['00699'] },
  'VETA-INTE': { text: 'VET INTE', ids: ['01695', '18405'] },
};

const META_LABEL: Record<Exclude<SignKind, 'word' | 'spell'>, string> = {
  point: '(pekar)',
  depict: '(beskriver)',
  gesture: '(gest)',
  unclear: '(otydligt)',
};

/** Hur ett ord eller en sammansättning skrivs i raden: versaler, mellanslag i stället för bindestreck. */
function readable(part: string): string {
  return part
    .replace(/\(.*?\)/g, '')
    .replace(/@.*$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLocaleUpperCase('sv');
}

/**
 * Tolka en glosa. `null` för hjälpglosor som inte är tecken (t.ex. "wtyp:" och "mtyp:men").
 */
export function parseGloss(gloss: string): { kind: SignKind; text: string; gloss?: string; ids?: string[] } | null {
  const g = gloss.trim();
  if (!g) return null;
  const base = g.replace(/\(.*?\)/g, '').replace(/@.*$/, '');
  const grammar = GRAMMAR_GLOSSES[base];
  if (grammar) return { kind: 'word', text: grammar.text, gloss: base, ids: grammar.ids };
  if (/^GLOSA:/i.test(g)) return { kind: 'unclear', text: META_LABEL.unclear };
  if (/^[a-zåäö]+:/.test(g)) return null;
  if (/^(PEK|POSS|PRO\d|PRO-|PRO$|OBJPRO)/.test(g)) return { kind: 'point', text: META_LABEL.point };
  const spelled = g.match(/^([A-ZÅÄÖ0-9]+)@b(@[a-z]+)*$/);
  if (spelled) return { kind: 'spell', text: spelled[1] };
  if (/^GEST|@g\b/.test(g)) return { kind: 'gesture', text: META_LABEL.gesture };
  if (/@p\b/.test(g) || /^FORM/.test(g) || g.includes('+')) return { kind: 'depict', text: META_LABEL.depict };
  const parts = g.split(/[\^|]/).map(readable).filter(Boolean);
  if (parts.length === 0) return { kind: 'unclear', text: META_LABEL.unclear };
  return { kind: 'word', text: parts.join(' + ') };
}

/** Bokstäverna i en bokstavering med bindestreck: "BY" → "B-Y". */
export const spelledOut = (letters: string) => [...letters].join('-');

/**
 * Koppla ett ord i raden till lexikonet. Finns flera varianter med samma ord väljs den som berättelsen
 * använder enligt korpusens lista, annars den första.
 */
export function findWord(text: string, lookup: TextLookup, storyWords: Set<string>): Word | undefined {
  const lower = text.toLocaleLowerCase('sv');
  for (const key of [lower, lower.replace(/ /g, '-'), lower.replace(/ /g, '')]) {
    const variants = lookup(key);
    if (variants?.length) return variants.find((w) => storyWords.has(w.id)) ?? variants[0];
  }
  return undefined;
}

/** Korta repliker som "Ja." och "Mmm." blir inte egna block. */
const isShortTranslation = (start: number, end: number, text: string) =>
  end - start < 1 || text.trim().split(/\s+/).length <= 2;

/** Dela berättelsen i block, ett per översättning, med tecknaren som översättningen hör till. */
export function buildBlocks(
  transcript: StoryTranscript,
  story: Pick<Story, 'words'>,
  lookup: TextLookup,
  hasWord: (id: string) => boolean = () => true,
): SignBlock[] {
  const storyWords = new Set(story.words);
  const tierIndex = new Map(transcript.tiers.map((t, i) => [t, i]));
  const blocks: SignBlock[] = [];
  transcript.tiers.forEach((tier, i) => {
    const m = tier.match(/^Översättning (S\d+)$/);
    if (!m) return;
    const dh = tierIndex.get(`Glosa_DH ${m[1]}`);
    const signsOfSigner = dh === undefined ? [] : transcript.annotations.filter((a) => a.tier === dh).sort((a, b) => a.start - b.start);
    for (const a of transcript.annotations) {
      if (a.tier !== i || !a.text.trim() || isShortTranslation(a.start, a.end, a.text)) continue;
      const signs: Sign[] = [];
      for (const s of signsOfSigner) {
        // Tecken som börjar inom blocket (med lite marginal i början)
        if (s.start < a.start - 0.1 || s.start >= a.end) continue;
        const parsed = parseGloss(s.text);
        if (!parsed) continue;
        let wordId: string | undefined;
        let askable = false;
        if (parsed.ids) {
          const ids = parsed.ids.filter(hasWord);
          wordId = ids.find((id) => storyWords.has(id)) ?? ids[0];
          askable = !!wordId;
        } else if (parsed.kind === 'word') {
          const single = !parsed.text.includes(' + ');
          const word = single ? findWord(parsed.text, lookup, storyWords) : undefined;
          wordId = word?.id;
          askable = !!word && parsed.text.length >= 2 && !/\d/.test(parsed.text) && !isSmallWord(parsed.text);
        }
        signs.push({ start: s.start, end: s.end, kind: parsed.kind, text: parsed.text, gloss: parsed.gloss, wordId, askable });
      }
      blocks.push({ start: a.start, end: a.end, translation: a.text.trim(), signs });
    }
  });
  return blocks.sort((a, b) => a.start - b.start);
}

/** Antal luckor efter hur många ord (inte pekningar, gester och liknande) blocket har. */
export function gapCount(wordCount: number): number {
  if (wordCount <= 2) return 1;
  if (wordCount <= 5) return 2;
  if (wordCount <= 9) return 3;
  return 4;
}

/** Antal felaktiga brickor. */
export const SIGN_DISTRACTORS = 3;

/**
 * Välj luckor och brickor för ett block. Ord man har i Lär mig eller Kan väljs i första hand.
 * Ett ord som förekommer två gånger i blocket blir aldrig lucka, eftersom det andra skulle avslöja svaret.
 * Felaktiga brickor tas från andra block i samma berättelse.
 */
export function buildRound(blocks: SignBlock[], index: number, familiar: Set<string>, rng: Rng = Math.random): SignRound {
  const block = blocks[index];
  const counts = new Map<string, number>();
  for (const s of block.signs) counts.set(s.text, (counts.get(s.text) ?? 0) + 1);
  const candidates = block.signs
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => s.askable && counts.get(s.text) === 1);
  const preferred = shuffle(
    candidates.filter(({ s }) => s.wordId && familiar.has(s.wordId)),
    rng,
  );
  const others = shuffle(
    candidates.filter(({ s }) => !(s.wordId && familiar.has(s.wordId))),
    rng,
  );
  const wordCount = block.signs.filter((s) => s.kind === 'word').length;
  const target = Math.min(gapCount(wordCount), candidates.length);
  // Luckor bredvid varandra blir mest en gissningslek om ordningen, så de undviks om det går
  const ordered = [...preferred, ...others];
  const picked: typeof candidates = [];
  for (const allowNeighbours of [false, true]) {
    for (const c of ordered) {
      if (picked.length >= target) break;
      if (picked.includes(c)) continue;
      if (!allowNeighbours && picked.some((p) => Math.abs(p.i - c.i) === 1)) continue;
      picked.push(c);
    }
  }
  const gaps = picked.sort((a, b) => a.i - b.i).map(({ s, i }) => ({ sign: i, answer: s.text }));

  const inBlock = new Set(block.signs.map((s) => s.text));
  const pool = [...new Set(blocks.flatMap((b) => b.signs.filter((s) => s.askable).map((s) => s.text)))].filter(
    (t) => !inBlock.has(t),
  );
  const distractors = gaps.length ? shuffle(pool, rng).slice(0, SIGN_DISTRACTORS) : [];
  return { gaps, chips: shuffle([...gaps.map((g) => g.answer), ...distractors], rng) };
}

export type GapResult = 'right' | 'swapped' | 'misplaced' | 'wrong';

/**
 * Bedöm luckorna. Ett ord som hör till en annan lucka i blocket är "misplaced"; har två luckor bytt
 * ord med varandra är båda "swapped". Båda räknas som fel men förklaras särskilt.
 */
export function judgeGaps(gaps: SignGap[], chosen: (string | null)[]): GapResult[] {
  const same = (a: string | null, b: string) => !!a && a.toLocaleLowerCase('sv') === b.toLocaleLowerCase('sv');
  return gaps.map((g, i) => {
    const c = chosen[i];
    if (same(c, g.answer)) return 'right';
    const j = gaps.findIndex((other, k) => k !== i && same(c, other.answer));
    if (j < 0) return 'wrong';
    return same(chosen[j], g.answer) ? 'swapped' : 'misplaced';
  });
}

/** Var tecknet som visas som "nu" sitter: det senast påbörjade tecknet i blocket. */
export function currentSign(block: SignBlock, time: number): number {
  let current = -1;
  block.signs.forEach((s, i) => {
    if (s.start <= time + 0.02) current = i;
  });
  return time > block.end + 0.3 ? -1 : current;
}
