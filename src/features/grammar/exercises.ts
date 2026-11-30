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
    case 'subjectMeaning':
      return task.mode === 'kind' ? subjectKind(task.subjects, task.count, ctx) : subjectNumber(task.subjects, task.count, ctx);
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
          tiles: scramble(item.signs, ctx.rng),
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
      return phraseQuestions(task.kind, task.count, ctx);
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

/** Ord som innehåller ett tal, t.ex. "klockan fem", "tredje plats" – inte "kvart i" eller "förra veckan". */
const NUMBER_WORD =
  /\b(en|ett|två|tre|fyra|fem|sex|sju|åtta|nio|tio|elva|tolv|första|andra|tredje|fjärde|femte|sjätte|sjunde|åttonde)\b/i;

/** Sifferteckenen i ett av lexikonets ämnen, ett per ordtext och bara de som innehåller ett tal. */
export function numberSigns(lib: Library, subject: string): Word[] {
  const index = lib.subjects.indexOf(subject);
  const words = index >= 0 ? (lib.wordsBySubject.get(index) ?? []) : [];
  // Inte ungefärliga klockslag eller upprepningar ("var tredje vecka"): där är det mer än talet som ändras
  const plain = (w: Word) => NUMBER_WORD.test(w.word) && !/^(ungefär|var |varannan|varje)/i.test(w.word);
  return uniqueByText(words.filter((w) => plain(w) && !lib.letterIds.has(w.id)));
}

/** Vad handlar tecknet om – klockslag, kronor, veckor …? Talet spelar ingen roll, bara rörelsen. */
function subjectKind(subjects: [string, string][], count: number, ctx: ExerciseContext): Question[] {
  const groups = subjects
    .map(([name, label]) => ({ label, words: numberSigns(ctx.lib, name) }))
    .filter((g) => g.words.length > 0);
  if (groups.length < 4) return [];
  const labels = groups.map((g) => g.label);
  // Ett tecken per ämne i tur och ordning, så att det blir en jämn blandning
  return shuffle(groups, ctx.rng)
    .slice(0, count)
    .map((group) => {
      const target = shuffle(group.words, ctx.rng)[0];
      const wrong = shuffle(
        labels.filter((l) => l !== group.label),
        ctx.rng,
      ).slice(0, 3);
      return {
        kind: 'sign',
        prompt: 'Vad handlar tecknet om?',
        label: target.word,
        wordId: target.id,
        reveal: target.word,
        options: withAnswer(group.label, wrong, ctx.rng),
        answer: group.label,
      };
    });
}

/** Ämnet står ovanför videon (t.ex. "Klockslag"), så det som ska läsas av är talet. */
function subjectNumber(subjects: [string, string][], count: number, ctx: ExerciseContext): Question[] {
  const groups = shuffle(
    subjects.map(([name, label]) => ({ label, words: numberSigns(ctx.lib, name) })).filter((g) => g.words.length >= 4),
    ctx.rng,
  );
  if (groups.length === 0) return [];
  const used = new Set<string>();
  const out: Question[] = [];
  for (let i = 0; out.length < count && i < count * 4; i++) {
    const group = groups[i % groups.length];
    const target = shuffle(group.words, ctx.rng).find((w) => !used.has(w.id));
    if (!target) continue;
    used.add(target.id);
    const wrong = shuffle(
      group.words.filter((w) => w.id !== target.id),
      ctx.rng,
    )
      .slice(0, 3)
      .map((w) => w.word);
    out.push({
      kind: 'sign',
      prompt: 'Vad betyder tecknet?',
      label: target.word,
      hint: group.label,
      wordId: target.id,
      options: withAnswer(target.word, wrong, ctx.rng),
      answer: target.word,
    });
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
  if (t.endsWith('?')) {
    const first = t.split(/[\s,]/)[0].toLowerCase();
    return QUESTION_WORDS.has(first) ? 'Frågeordsfråga' : 'Ja/nej-fråga';
  }
  return t.endsWith('.') ? 'Påstående' : null;
}

function phraseQuestions(kind: PhraseKind, count: number, ctx: ExerciseContext): Question[] {
  const options = PHRASE_OPTIONS[kind];
  const buckets = new Map<string, Phrase[]>(options.map((o) => [o, []]));
  for (const p of ctx.phrases) {
    if (!p.video) continue;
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
      prompt: kind === 'negation' ? 'Är meningen nekad?' : 'Vad är det för sorts mening?',
      label: p.text,
      video: p.video,
      text: p.text,
      options,
      answer: options[c],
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

/** Blanda brickorna, men aldrig så att de redan ligger i rätt ordning. */
export function scramble(signs: SignRef[], rng: Rng): SignRef[] {
  if (signs.length < 2) return [...signs];
  for (let i = 0; i < 20; i++) {
    const s = shuffle(signs, rng);
    if (!sameOrder(s, signs)) return s;
  }
  return [...signs].reverse();
}

export function sameOrder(a: SignRef[], b: SignRef[]): boolean {
  return a.length === b.length && a.every((s, i) => s.gloss === b[i].gloss);
}

function itemExists(item: ClassifyItem, lib: Library): boolean {
  return 'clip' in item ? item.clip in CLIPS : lib.byId.has(item.id);
}
