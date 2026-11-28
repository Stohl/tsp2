/**
 * Luckövning för meningar.
 *
 * Meningen visas först dold, ord för ord som grå streck. Några av de tecken som lexikonet har kopplat till meningen
 * blir luckor som fylls i med ordbrickor. Felaktiga brickor hämtas från ord man kan, i samma ordklass och gärna med
 * samma böjningsändelse, så att formen inte avslöjar svaret. Övriga ord kan visas som ledtråd, en tredjedel i taget,
 * småorden först.
 *
 * Allt är rena funktioner så att det går att testa.
 */
import type { Phrase, Word } from '../data/types';
import { shuffle, type Rng } from './random';

export interface ClozeToken {
  /** Texten precis som i meningen */
  text: string;
  /** Ett ord, inte mellanslag eller skiljetecken */
  word: boolean;
  /** Tecknet som lexikonet har kopplat till ordet i meningen */
  wordId?: string;
}

export interface ClozeBlank {
  /** Index i `tokens` */
  token: number;
  wordId: string;
  /** Rätt bricka, som den visas */
  answer: string;
}

export interface Cloze {
  tokens: ClozeToken[];
  /** Luckorna i den ordning de står i meningen */
  blanks: ClozeBlank[];
  /** Alla brickor, rätta och felaktiga, i slumpad ordning */
  chips: string[];
  /** Övriga ord (index i `tokens`) i den ordning de visas som ledtråd */
  hintOrder: number[];
}

export type WordLookup = (id: string) => Word | undefined;

/** Antal steg för "Visa fler ord": varje tryck visar en tredjedel. */
export const HINT_STEPS = 3;
/** Antal felaktiga brickor. */
export const DISTRACTORS = 3;

const WORD = /[\p{L}\p{N}][\p{L}\p{N}'’:-]*/gu;

/** Dela meningen i ord och det som står mellan dem (mellanslag, skiljetecken). */
export function tokenize(text: string): ClozeToken[] {
  const out: ClozeToken[] = [];
  let last = 0;
  for (const m of text.matchAll(WORD)) {
    const start = m.index ?? 0;
    if (start > last) out.push({ text: text.slice(last, start), word: false });
    out.push({ text: m[0], word: true });
    last = start + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), word: false });
  return out;
}

const lower = (s: string) => s.toLocaleLowerCase('sv');
const STEM_SUFFIXES = ['a', 'er', 'ar', 'or', 'e'];

/** Grundformen och dess stammar, t.ex. "åka" → ["åka", "åk"], så att "åkte" hittas. */
function stems(word: string): string[] {
  const w = lower(word);
  const out = [w];
  for (const s of STEM_SUFFIXES) if (w.endsWith(s) && w.length - s.length >= 2) out.push(w.slice(0, -s.length));
  return out;
}

/**
 * Hitta vilka ord i meningen som lexikonets taggade tecken motsvarar och sätt `wordId` på dem.
 * Först exakta träffar, sedan uttryck med flera ord, sist böjda former (samma början, högst fyra bokstäver till).
 */
export function matchTaggedWords(tokens: ClozeToken[], wordIds: string[], lookup: WordLookup): void {
  const words = tokens.map((t, i) => (t.word ? i : -1)).filter((i) => i >= 0);
  const free = (i: number) => tokens[i].wordId === undefined;
  const tags = wordIds.map((id) => ({ id, text: lookup(id)?.word ?? '' })).filter((t) => t.text);
  const done = new Set<string>();

  for (const tag of tags) {
    if (/\s/.test(tag.text)) continue;
    const i = words.find((w) => free(w) && lower(tokens[w].text) === lower(tag.text));
    if (i !== undefined) {
      tokens[i].wordId = tag.id;
      done.add(tag.id);
    }
  }

  for (const tag of tags) {
    if (done.has(tag.id) || !/\s/.test(tag.text)) continue;
    const parts = lower(tag.text).split(/\s+/);
    for (let k = 0; k + parts.length <= words.length; k++) {
      const span = parts.map((_, j) => words[k + j]);
      const fits = span.every((w, j) => free(w) && lower(tokens[w].text).startsWith(parts[j].slice(0, Math.max(3, parts[j].length - 1))));
      if (fits) {
        for (const w of span) tokens[w].wordId = tag.id;
        done.add(tag.id);
        break;
      }
    }
  }

  for (const tag of tags) {
    if (done.has(tag.id) || /\s/.test(tag.text)) continue;
    const variants = stems(tag.text).filter((v) => v.length >= 2);
    const i = words.find((w) => {
      if (!free(w)) return false;
      const t = lower(tokens[w].text);
      return variants.some((v) => t.startsWith(v) && t.length - v.length <= 4);
    });
    if (i !== undefined) {
      tokens[i].wordId = tag.id;
      done.add(tag.id);
    }
  }
}

/** Så visas ett ord på en bricka: med liten bokstav, utom namn (där lexikonets ord börjar med stor bokstav). */
export function chipText(form: string, word: Word | undefined): string {
  const first = word?.word.charAt(0) ?? '';
  return first && first !== lower(first) ? form : lower(form);
}

const CONTENT_CLASSES = new Set(['substantiv', 'verb', 'adjektiv']);
const MIDDLE_CLASSES = new Set(['adverb', 'räkneord', 'interjektion']);
const SMALL_CLASSES = new Set(['pronomen', 'konjunktion', 'preposition', 'artikel']);
/**
 * Svenska småord: pronomen, hjälpverb, prepositioner, konjunktioner och liknande. De blir luckor bara om det behövs
 * för att få minst två, och visas först som ledtråd. Listan går före lexikonets ordklass, som är opålitlig för just
 * småord ("måste" står som substantiv och "på" som adjektiv).
 */
const SMALL_WORDS = new Set(
  (
    'att och i på en ett det den de som är var varit vara har hade haft om för till med av så men jag du han hon hen vi ni ' +
    'man sig mig dig oss er dem honom henne inte kan kunde ska skulle vill ville måste blir blev bli när då där här eller än ' +
    'också bara min mitt mina din ditt dina sin sitt sina vår vårt våra ert era hans hennes hens deras från hos vid under ' +
    'efter innan vad vem vilken vilket vilka hur varför allt alla något någon några inget ingen inga denna detta dessa ju nog väl'
  ).split(' '),
);

const isSmall = (text: string) => SMALL_WORDS.has(lower(text));
/** Ett svenskt småord (pronomen, hjälpverb, preposition …). Används också i Tecken för tecken. */
export const isSmallWord = isSmall;

/** Gruppen ett ord jämförs inom när felaktiga brickor väljs: småord för sig, annars lexikonets ordklass. */
function classKey(text: string, word: Word | undefined): string {
  return isSmall(text) ? 'småord' : word?.wordClass ?? '';
}

/** Antal luckor efter meningens längd. */
export function blankCount(wordCount: number): number {
  if (wordCount <= 5) return 2;
  if (wordCount <= 10) return 3;
  return 4;
}

/** Välj luckor: meningens huvudord först, sedan innehållsord, småord bara om det behövs för att få minst två. */
export function chooseBlanks(tokens: ClozeToken[], phrase: Phrase, lookup: WordLookup, rng: Rng): ClozeBlank[] {
  const wordTokens = tokens.filter((t) => t.word);
  const counts = new Map<string, number>();
  for (const t of wordTokens) counts.set(lower(t.text), (counts.get(lower(t.text)) ?? 0) + 1);
  const taggedCount = new Map<string, number>();
  for (const t of tokens) if (t.wordId) taggedCount.set(t.wordId, (taggedCount.get(t.wordId) ?? 0) + 1);

  const candidates = tokens
    .map((t, i) => ({ t, i }))
    .filter(({ t }) => t.word && t.wordId && taggedCount.get(t.wordId) === 1)
    // samma ord två gånger i meningen skulle avslöja luckan när det andra visas som ledtråd
    .filter(({ t }) => counts.get(lower(t.text)) === 1 && t.text.length >= 2 && !/\d/.test(t.text));

  const tierOf = (t: ClozeToken) => {
    if (isSmall(t.text)) return 3;
    if (t.wordId === phrase.mainWord) return 0;
    const cls = lookup(t.wordId!)?.wordClass ?? '';
    if (CONTENT_CLASSES.has(cls)) return 1;
    if (MIDDLE_CLASSES.has(cls)) return 2;
    return 3;
  };
  const tiers: (typeof candidates)[] = [[], [], [], []];
  for (const c of candidates) tiers[tierOf(c.t)].push(c);

  const target = Math.min(blankCount(wordTokens.length), candidates.length);
  const picked: typeof candidates = [];
  for (const [n, tier] of tiers.entries()) {
    // småord bara så många som behövs för att få två luckor
    const limit = n === 3 ? Math.min(target, 2) : target;
    for (const c of shuffle(tier, rng)) {
      if (picked.length >= limit) break;
      picked.push(c);
    }
  }
  return picked
    .sort((a, b) => a.i - b.i)
    .map(({ t, i }) => ({ token: i, wordId: t.wordId!, answer: chipText(t.text, lookup(t.wordId!)) }));
}

// ------------------------------------------------------------------ Felaktiga brickor

export interface FormPoolEntry {
  wordId: string;
  /** Formen som den står i någon mening, t.ex. "jackan" */
  form: string;
}

/** Alla böjda former av taggade ord i alla meningar, efter ordklass. */
export type FormPool = Map<string, FormPoolEntry[]>;

const poolCache = new WeakMap<Phrase[], FormPool>();

export function buildFormPool(phrases: Phrase[], lookup: WordLookup): FormPool {
  const cached = poolCache.get(phrases);
  if (cached) return cached;
  const pool: FormPool = new Map();
  const seen = new Set<string>();
  for (const p of phrases) {
    const tokens = tokenize(p.text);
    matchTaggedWords(tokens, p.words, lookup);
    for (const t of tokens) {
      if (!t.wordId || t.text.length < 2 || /\d/.test(t.text)) continue;
      const word = lookup(t.wordId);
      if (!word?.wordClass || /\s/.test(word.word)) continue;
      const form = chipText(t.text, word);
      const cls = classKey(t.text, word);
      const key = `${cls}|${lower(form)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      let list = pool.get(cls);
      if (!list) pool.set(cls, (list = []));
      list.push({ wordId: t.wordId, form });
    }
  }
  poolCache.set(phrases, pool);
  return pool;
}

/** Hur många bokstäver i slutet två ord har gemensamt (högst 3). */
function sharedEnding(a: string, b: string): number {
  const x = lower(a);
  const y = lower(b);
  let n = 0;
  while (n < 3 && n < x.length && n < y.length && x[x.length - 1 - n] === y[y.length - 1 - n]) n++;
  return n;
}

/**
 * Felaktiga brickor: i första hand ord man kan, i samma ordklass som en lucka och med samma ändelse
 * ("mössan" → "jackan", "skolan"). Aldrig ord som står i meningen eller har samma betydelse som en lucka.
 */
export function pickDistractors(
  tokens: ClozeToken[],
  blanks: ClozeBlank[],
  pool: FormPool,
  known: Set<string>,
  lookup: WordLookup,
  rng: Rng,
  count = DISTRACTORS,
): string[] {
  if (blanks.length === 0) return [];
  const usedForms = new Set(tokens.filter((t) => t.word).map((t) => lower(t.text)));
  const usedIds = new Set(tokens.map((t) => t.wordId).filter((id): id is string => !!id));
  const groups = new Set(blanks.map((b) => lookup(b.wordId)?.meaningGroup).filter((g): g is number => !!g));
  const ok = (e: FormPoolEntry) => {
    if (usedForms.has(lower(e.form)) || usedIds.has(e.wordId)) return false;
    const g = lookup(e.wordId)?.meaningGroup;
    return !g || !groups.has(g);
  };

  const out: string[] = [];
  for (let k = 0; k < count; k++) {
    const blank = blanks[k % blanks.length];
    const cls = classKey(blank.answer, lookup(blank.wordId));
    const sameClass = (pool.get(cls) ?? []).filter(ok);
    const anyClass = [...pool.entries()].filter(([k]) => (cls === 'småord') === (k === 'småord')).flatMap(([, v]) => v).filter(ok);
    const ending = (e: FormPoolEntry) => (blank.answer.length > 3 ? sharedEnding(e.form, blank.answer) : 0);
    const tiers = [
      sameClass.filter((e) => known.has(e.wordId) && ending(e) >= 2),
      sameClass.filter((e) => known.has(e.wordId) && ending(e) >= 1),
      sameClass.filter((e) => known.has(e.wordId)),
      sameClass.filter((e) => ending(e) >= 2),
      sameClass,
      anyClass.filter((e) => known.has(e.wordId)),
      anyClass,
    ];
    const tier = tiers.find((t) => t.length > 0);
    if (!tier) break;
    const pick = tier[Math.floor(rng() * tier.length)];
    out.push(pick.form);
    usedForms.add(lower(pick.form));
    usedIds.add(pick.wordId);
  }
  return out;
}

// ------------------------------------------------------------------ Ledtrådar

/** Ordningen för "Visa fler ord": småord först, sedan övriga ord, de taggade innehållsorden sist. */
export function hintOrder(tokens: ClozeToken[], blanks: ClozeBlank[], lookup: WordLookup, rng: Rng): number[] {
  const blankSet = new Set(blanks.map((b) => b.token));
  const rank = (t: ClozeToken) => {
    const cls = t.wordId ? lookup(t.wordId)?.wordClass ?? '' : '';
    if (SMALL_CLASSES.has(cls) || isSmall(t.text)) return 0;
    if (MIDDLE_CLASSES.has(cls)) return 1;
    if (!t.wordId) return 2;
    return 3;
  };
  const ranks: number[][] = [[], [], [], []];
  tokens.forEach((t, i) => {
    if (t.word && !blankSet.has(i)) ranks[rank(t)].push(i);
  });
  return ranks.flatMap((r) => shuffle(r, rng));
}

/** Hur många ord som visas efter `step` tryck på "Visa fler ord". */
export function revealedCount(total: number, step: number): number {
  return Math.min(total, Math.ceil((total * step) / HINT_STEPS));
}

// ------------------------------------------------------------------ Hela övningen

/** Bygg luckövningen för en mening. `null` om meningen inte har något ord som kan bli lucka. */
export function buildCloze(
  phrase: Phrase,
  lookup: WordLookup,
  pool: FormPool,
  known: Set<string>,
  rng: Rng = Math.random,
): Cloze | null {
  const tokens = tokenize(phrase.text);
  matchTaggedWords(tokens, phrase.words, lookup);
  const blanks = chooseBlanks(tokens, phrase, lookup, rng);
  if (blanks.length === 0) return null;
  const distractors = pickDistractors(tokens, blanks, pool, known, lookup, rng);
  return {
    tokens,
    blanks,
    chips: shuffle([...blanks.map((b) => b.answer), ...distractors], rng),
    hintOrder: hintOrder(tokens, blanks, lookup, rng),
  };
}

export const sameWord = (a: string, b: string) => lower(a) === lower(b);
