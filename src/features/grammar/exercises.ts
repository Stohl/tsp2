/**
 * Bygger frågorna till en grammatikövning. Rena funktioner: allt som behövs skickas in (ordförrådet, meningarna,
 * formbeskrivningar och en slumpgenerator), så att det går att testa.
 */
import type { Library, Phrase, Word } from '../../data/types';
import { shuffle, type Rng } from '../../lib/random';
import { CLIPS } from './clips';
import type { ClassifyItem, PhraseKind, Question, SignRef, Task } from './types';

export interface ExerciseContext {
  lib: Library;
  /** Lexikonets meningar (behövs bara för uppgifter av typen phrase) */
  phrases: Phrase[];
  /** Formbeskrivningar (ord-id → beskrivning) för tecknen i uppgifter av typen form, hämtade i förväg */
  forms: Map<string, string>;
  rng: Rng;
}

export const PHRASE_OPTIONS: Record<PhraseKind, string[]> = {
  negation: ['Nekad', 'Inte nekad'],
  question: ['Påstående', 'Fråga'],
  sentenceType: ['Påstående', 'Ja/nej-fråga', 'Frågeordsfråga'],
};

export const WORD_CLASSES = ['substantiv', 'verb', 'adjektiv', 'adverb', 'pronomen'];

const QUESTION_WORDS = new Set([
  'vad',
  'var',
  'vart',
  'varifrån',
  'varför',
  'hur',
  'vem',
  'vems',
  'när',
  'vilken',
  'vilket',
  'vilka',
]);
const NEGATION = /\b(inte|aldrig|ingen|inget|inga|ej)\b/i;

/** Alla frågor i en övning, del för del. */
export function buildQuestions(tasks: Task[], ctx: ExerciseContext): Question[] {
  return tasks.flatMap((task) => buildTask(task, ctx));
}

export function buildTask(task: Task, ctx: ExerciseContext): Question[] {
  switch (task.type) {
    case 'signMeaning':
      return signMeaning(task.question, task.pool, task.count, ctx);
    case 'count':
      return countQuestions(task.plain, task.subjects, task.count, ctx);
    case 'sequence':
      return shuffle(task.items, ctx.rng)
        .slice(0, task.count)
        .map((item) => {
          const others = task.items.map((i) => i.answer);
          const options = withAnswer(item.answer, fillWrong(item.answer, item.wrong, others, 3, ctx.rng), ctx.rng);
          return {
            kind: 'sequence',
            prompt: 'Vad betyder meningen?',
            label: item.answer,
            signs: item.signs,
            options,
            answer: item.answer,
          };
        });
    case 'order':
      return shuffle(task.items, ctx.rng)
        .slice(0, task.count)
        .map((item) => ({
          kind: 'order',
          prompt: 'Lägg tecknen i rätt ordning',
          label: item.meaning,
          meaning: item.meaning,
          signs: item.signs,
          also: item.also,
          note: item.note,
          tiles: scramble(item.signs, ctx.rng, item.also),
        }));
    case 'classify':
      return shuffle(
        task.items.filter((i) => itemExists(i, ctx.lib)),
        ctx.rng,
      )
        .slice(0, task.count)
        .map((item): Question =>
          'clip' in item
            ? {
                kind: 'clip',
                prompt: task.question,
                label: CLIPS[item.clip].meaning,
                clip: item.clip,
                options: task.options,
                answer: item.answer,
              }
            : {
                kind: 'sign',
                prompt: task.question,
                label: item.gloss,
                gloss: item.gloss,
                wordId: item.id,
                options: task.options,
                answer: item.answer,
              },
        );
    case 'form':
      return formQuestions(task.pool, task.count, ctx);
    case 'wordClass':
      return wordClassQuestions(task.count, ctx);
    case 'phrase':
      return phraseQuestions(task.kind, task.count, ctx, task.easy);
  }
}

// ------------------------------------------------------------------ Tecken → betydelse

function signMeaning(question: string, pool: { id: string; label: string }[], count: number, ctx: ExerciseContext): Question[] {
  const usable = pool.filter((p) => ctx.lib.byId.has(p.id));
  const labels = [...new Set(usable.map((p) => p.label))];
  return shuffle(usable, ctx.rng)
    .slice(0, count)
    .map((target) => {
      const wrong = shuffle(
        labels.filter((l) => l !== target.label),
        ctx.rng,
      ).slice(0, 3);
      return {
        kind: 'sign',
        prompt: question,
        label: target.label,
        wordId: target.id,
        options: withAnswer(target.label, wrong, ctx.rng),
        answer: target.label,
      };
    });
}

/** Räkneorden ETT–FEM i lexikonet: ord-id och tal. */
export const PLAIN_NUMBERS: [id: string, value: number][] = [
  ['02852', 1],
  ['11879', 2],
  ['11880', 3],
  ['11881', 4],
  ['11882', 5],
];

export const COUNT_OPTIONS = ['1', '2', '3', '4', '5'];

const NUMBER_VALUES: Record<string, number> = {
  en: 1,
  ett: 1,
  första: 1,
  två: 2,
  andra: 2,
  tre: 3,
  tredje: 3,
  fyra: 4,
  fjärde: 4,
  fem: 5,
  femte: 5,
};

/**
 * Talet 1–5 i ett siffertecken, läst ur ordet: "fem kronor" → 5, "tredje plats" → 3. Null för större tal, för ord utan
 * tal och för ungefärliga klockslag och upprepningar ("var tredje vecka"), där handformen inte bara visar talet.
 */
export function numberValue(word: string): number | null {
  if (/^(ungefär|vart? |varannan|varje)/i.test(word)) return null;
  // Ordvis och inte med \b, som inte räknar å, ä och ö som bokstäver
  const found = new Set(
    word
      .toLowerCase()
      .split(/[^\p{L}]+/u)
      .flatMap((token) => (token in NUMBER_VALUES ? [NUMBER_VALUES[token]] : [])),
  );
  return found.size === 1 ? [...found][0] : null;
}

/** Sifferteckenen 1–5 i ett av lexikonets ämnen, ett per ordtext. */
export function numberSigns(lib: Library, subject: string): Word[] {
  const index = lib.subjects.indexOf(subject);
  const words = index >= 0 ? (lib.wordsBySubject.get(index) ?? []) : [];
  return uniqueByText(words.filter((w) => numberValue(w.word) !== null && !lib.letterIds.has(w.id)));
}

/**
 * Hur många? Först några av räkneorden ETT–FEM, sedan siffertecken ur olika ämnen. Ämnet står ovanför videon, och
 * svaret är bara talet – man behöver inte kunna tecknen för klockslag eller kronor, bara se handformen.
 */
function countQuestions(plain: number, subjects: [string, string][], count: number, ctx: ExerciseContext): Question[] {
  const question = (wordId: string, value: number, hint: string): Question => {
    const word = ctx.lib.byId.get(wordId)!;
    return {
      kind: 'sign',
      prompt: 'Hur många?',
      label: word.word,
      hint,
      reveal: word.word,
      wordId,
      options: COUNT_OPTIONS,
      answer: String(value),
    };
  };
  const out = shuffle(
    PLAIN_NUMBERS.filter(([id]) => ctx.lib.byId.has(id)),
    ctx.rng,
  )
    .slice(0, plain)
    .map(([id, value]) => question(id, value, 'Ett tal'));

  const groups = shuffle(
    subjects
      .map(([name, label]) => ({ label, words: shuffle(numberSigns(ctx.lib, name), ctx.rng) }))
      .filter((g) => g.words.length > 0),
    ctx.rng,
  );
  // Ett tecken per ämne i tur och ordning, så att det blir en blandning
  for (let round = 0, added = 0; added < count && round < count; round++) {
    for (const group of groups) {
      if (added >= count) break;
      const w = group.words[round];
      if (!w) continue;
      out.push(question(w.id, numberValue(w.word)!, group.label));
      added++;
    }
  }
  return out;
}

/** Ett ord per ordtext (lexikonet har ofta flera varianter av samma ord). */
function uniqueByText(words: Word[]): Word[] {
  const seen = new Set<string>();
  return words.filter((w) => {
    const key = w.word.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// ------------------------------------------------------------------ Formbeskrivningar

/** Beskrivningar som passar i en övning: en del (inga //), inte bokstaverade, inte för långa. */
export function usableForm(form: string | undefined): form is string {
  return !!form && !form.includes('//') && !form.startsWith('Bokstaveras') && form.length <= 140;
}

function formQuestions(pool: string[], count: number, ctx: ExerciseContext): Question[] {
  const entries = pool.flatMap((id) => {
    const f = ctx.forms.get(id);
    return ctx.lib.byId.has(id) && usableForm(f) ? [[id, f] as [string, string]] : [];
  });
  if (entries.length < 4) return [];
  const distinct = new Map<string, string>();
  for (const [id, f] of entries) if (![...distinct.values()].includes(f)) distinct.set(id, f);
  const all = [...distinct.entries()];
  return shuffle(all, ctx.rng)
    .slice(0, count)
    .map(([id, form]) => {
      const word = ctx.lib.byId.get(id)!;
      const wrong = shuffle(
        all.filter(([other]) => other !== id).map(([, f]) => f),
        ctx.rng,
      ).slice(0, 2);
      return {
        kind: 'sign',
        prompt: 'Vilken beskrivning passar?',
        label: word.word,
        gloss: word.word.toUpperCase(),
        wordId: id,
        options: withAnswer(form, wrong, ctx.rng),
        answer: form,
      };
    });
}

// ------------------------------------------------------------------ Ordklasser

export function wordClassCandidates(lib: Library): Word[] {
  const early = lib.lists.filter((l) => l.difficulty === 'nyborjare' || l.difficulty === 'lite_erfaren');
  const words = early
    .flatMap((l) => l.wordIds)
    .map((id) => lib.byId.get(id))
    .filter((w): w is Word => !!w && !!w.wordClass && WORD_CLASSES.includes(w.wordClass) && !lib.letterIds.has(w.id));
  return uniqueByText(words);
}

function wordClassQuestions(count: number, ctx: ExerciseContext): Question[] {
  const candidates = wordClassCandidates(ctx.lib);
  // Lika många av varje ordklass så långt det går, annars blir det nästan bara substantiv
  const byClass = WORD_CLASSES.map((c) =>
    shuffle(
      candidates.filter((w) => w.wordClass === c),
      ctx.rng,
    ),
  );
  const picked: Word[] = [];
  for (let round = 0; picked.length < count && round < count; round++) {
    for (const list of shuffle(byClass, ctx.rng)) {
      if (picked.length >= count) break;
      const w = list[round];
      if (w) picked.push(w);
    }
  }
  return picked.map((w) => ({
    kind: 'sign',
    prompt: 'Vilken ordklass har ordet?',
    label: w.word,
    gloss: w.word.toUpperCase(),
    wordId: w.id,
    options: WORD_CLASSES,
    answer: w.wordClass!,
  }));
}

// ------------------------------------------------------------------ Meningar ur lexikonet

/** En mening, inte flera, utan alternativ eller dialogstreck. */
export function isSingleSentence(text: string): boolean {
  const t = text.trim();
  if (!t || t.length > 80 || /\/|\s[–-]\s|^-|alt\s?\d|\.\.|\(/i.test(t)) return false;
  const body = t.slice(0, -1);
  return /[.?!]$/.test(t) && !/[.?!]/.test(body);
}

export function phraseCategory(kind: PhraseKind, text: string): string | null {
  if (!isSingleSentence(text)) return null;
  const t = text.trim();
  if (kind === 'negation') return NEGATION.test(t) ? 'Nekad' : 'Inte nekad';
  if (kind === 'question') return t.endsWith('?') ? 'Fråga' : t.endsWith('.') ? 'Påstående' : null;
  if (t.endsWith('?')) {
    const first = t.split(/[\s,]/)[0].toLowerCase();
    return QUESTION_WORDS.has(first) ? 'Frågeordsfråga' : 'Ja/nej-fråga';
  }
  return t.endsWith('.') ? 'Påstående' : null;
}

/** Korta meningar på lexikonets två lättaste nivåer. */
export function isEasyPhrase(p: Phrase): boolean {
  return (p.level === 1 || p.level === 2) && p.text.trim().split(/\s+/).length <= 6;
}

/** Vad som syns i ansiktet för varje satstyp – visas efter svaret, så att man lär sig skillnaden. */
const SENTENCE_TYPE_EXPLAIN: Record<string, string> = {
  Påstående: 'Påstående: inga särskilda signaler i ansiktet.',
  'Ja/nej-fråga': 'Ja/nej-fråga: höjda ögonbryn och huvudet lite framåt.',
  Frågeordsfråga: 'Frågeordsfråga: ett frågeord (VAD, VAR, VEM, HUR …) och oftast sänkta ögonbryn.',
};

function phraseQuestions(kind: PhraseKind, count: number, ctx: ExerciseContext, easy = false): Question[] {
  const options = PHRASE_OPTIONS[kind];
  const buckets = new Map<string, Phrase[]>(options.map((o) => [o, []]));
  for (const p of ctx.phrases) {
    if (!p.video || (easy && !isEasyPhrase(p))) continue;
    const c = phraseCategory(kind, p.text);
    if (c) buckets.get(c)?.push(p);
  }
  const shuffled = options.map((o) => shuffle(buckets.get(o) ?? [], ctx.rng));
  const out: Question[] = [];
  // Turas om mellan kategorierna så att det blir en jämn blandning
  const order = shuffle(
    Array.from({ length: count }, (_, i) => i % options.length),
    ctx.rng,
  );
  const next = options.map(() => 0);
  for (const c of order) {
    const p = shuffled[c][next[c]++];
    if (!p) continue;
    out.push({
      kind: 'phrase',
      prompt:
        kind === 'negation'
          ? 'Är meningen nekad?'
          : kind === 'question'
            ? 'Fråga eller påstående?'
            : 'Vad är det för sorts mening?',
      label: p.text,
      video: p.video,
      text: p.text,
      options,
      answer: options[c],
      hint: kind === 'negation' ? undefined : 'Titta på ögonbrynen och huvudet',
      explain: kind === 'negation' ? undefined : SENTENCE_TYPE_EXPLAIN[phraseCategory('sentenceType', p.text) ?? ''],
    });
  }
  return out;
}

// ------------------------------------------------------------------ Hjälpfunktioner

function withAnswer(answer: string, wrong: string[], rng: Rng): string[] {
  return shuffle([answer, ...wrong.filter((w) => w !== answer)], rng);
}

/** Felaktiga alternativ: de angivna, och vid behov svar från andra frågor. */
function fillWrong(answer: string, wrong: string[], others: string[], n: number, rng: Rng): string[] {
  const out = [...new Set(wrong.filter((w) => w !== answer))];
  for (const o of shuffle(others, rng)) {
    if (out.length >= n) break;
    if (o !== answer && !out.includes(o)) out.push(o);
  }
  return out.slice(0, n);
}

/** Blanda brickorna, men aldrig så att de redan ligger i en ordning som räknas som rätt. */
export function scramble(signs: SignRef[], rng: Rng, also: SignRef[][] = []): SignRef[] {
  if (signs.length < 2) return [...signs];
  const accepted = [signs, ...also];
  for (let i = 0; i < 30; i++) {
    const s = shuffle(signs, rng);
    if (!accepted.some((a) => sameOrder(s, a))) return s;
  }
  return [...signs].reverse();
}

/** Är ordningen rätt – den vanliga eller någon av de andra som också godtas? */
export function acceptedOrder(chosen: SignRef[], signs: SignRef[], also: SignRef[][] = []): boolean {
  return [signs, ...also].some((a) => sameOrder(chosen, a));
}

export function sameOrder(a: SignRef[], b: SignRef[]): boolean {
  return a.length === b.length && a.every((s, i) => s.gloss === b[i].gloss);
}

function itemExists(item: ClassifyItem, lib: Library): boolean {
  return 'clip' in item ? item.clip in CLIPS : lib.byId.has(item.id);
}
