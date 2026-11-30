/**
 * Val av ord till övningarna Teckna själv och Se tecknet.
 */
import type { Library, Word } from '../data/types';
import { meaningKey } from '../data/load';
import { isDue, type LearningSystem, type WordProgress } from './learning';
import { shuffle, type Rng } from './random';

export const SESSION_SIZE = 10;
const NO_PRIORITY = 999;

export interface SessionOptions {
  size?: number;
  /** Antal lärda ord som repeteras (inställning 0–5) */
  reviewCount: number;
  system: LearningSystem;
  now?: Date;
  rng?: Rng;
}

const lastPracticed = (p: WordProgress | undefined) => (p?.last ? new Date(p.last).getTime() : 0);

/**
 * Ord att lära mig i den ordning de ska övas: de som övats senast först (så att man jobbar klart med
 * samma ord tills de sitter), sedan ord som aldrig övats i ordlistornas ordning.
 */
export function learningQueue(lib: Library, progress: Record<string, WordProgress>): Word[] {
  return lib.words
    .filter((w) => progress[w.id]?.level === 1)
    .sort((a, b) => {
      const t = lastPracticed(progress[b.id]) - lastPracticed(progress[a.id]);
      if (t !== 0) return t;
      const pa = lib.priorityByWord.get(a.id) ?? NO_PRIORITY;
      const pb = lib.priorityByWord.get(b.id) ?? NO_PRIORITY;
      return pa - pb || a.id.localeCompare(b.id);
    });
}

/** Lärda ord i den ordning de ska repeteras. */
export function reviewQueue(
  lib: Library,
  progress: Record<string, WordProgress>,
  system: LearningSystem,
  now: Date,
  rng: Rng,
): { due: Word[]; rest: Word[] } {
  const learned = lib.words.filter((w) => progress[w.id]?.level === 2);
  if (system !== 'spaced') {
    const shuffled = shuffle(learned, rng);
    return { due: shuffled, rest: [] };
  }
  const dueTime = (w: Word) => (progress[w.id].due ? new Date(progress[w.id].due!).getTime() : 0);
  const sorted = [...learned].sort((a, b) => dueTime(a) - dueTime(b));
  return {
    due: sorted.filter((w) => isDue(progress[w.id], now)),
    rest: sorted.filter((w) => !isDue(progress[w.id], now)),
  };
}

/**
 * En vanlig omgång: (size − reviewCount) ord att lära mig + reviewCount lärda ord.
 * Saknas ord i ena gruppen fylls det på från den andra. Ord med samma betydelse tas bara med en gång.
 */
export function buildPracticeSession(lib: Library, progress: Record<string, WordProgress>, opts: SessionOptions): Word[] {
  const size = opts.size ?? SESSION_SIZE;
  const rng = opts.rng ?? Math.random;
  const now = opts.now ?? new Date();
  const reviewCount = Math.max(0, Math.min(size, opts.reviewCount));

  const learning = learningQueue(lib, progress);
  const { due, rest } = reviewQueue(lib, progress, opts.system, now, rng);

  const used = new Set<string>();
  const picked: Word[] = [];
  const take = (candidates: Word[], limit: number) => {
    let taken = 0;
    for (const w of candidates) {
      if (taken >= limit || picked.length >= size) break;
      const key = meaningKey(w);
      if (used.has(key)) continue;
      used.add(key);
      picked.push(w);
      taken++;
    }
  };

  take(learning, size - reviewCount);
  take(due, reviewCount);
  // Fyll på om någon grupp inte räckte till
  take(learning, size);
  take(due, size);
  take(rest, size);

  return shuffle(picked, rng);
}

/** Minsta antal ord i Kan för att Repetera ska visas på startsidan. */
export const REVIEW_MIN = 10;

/**
 * Ord du kan, de du inte övat på längst först (med "Repetition med intervall": de som är på tur först).
 * Ord som lagts i Kan utan att ha övats kommer allra först.
 */
export function oldestLearned(lib: Library, progress: Record<string, WordProgress>, system: LearningSystem): Word[] {
  const time = (w: Word) => {
    const p = progress[w.id];
    const when = system === 'spaced' && p.due ? p.due : p.last;
    return when ? new Date(when).getTime() : 0;
  };
  return lib.words.filter((w) => progress[w.id]?.level === 2).sort((a, b) => time(a) - time(b));
}

/** Repetera: en omgång med bara ord du kan. De äldsta först, med lite slump bland dem. */
export function buildReviewSession(
  lib: Library,
  progress: Record<string, WordProgress>,
  opts: { system: LearningSystem; size?: number; rng?: Rng },
): Word[] {
  const size = opts.size ?? SESSION_SIZE;
  const rng = opts.rng ?? Math.random;
  const ordered = oldestLearned(lib, progress, opts.system);
  const candidates = [...shuffle(ordered.slice(0, size * 2), rng), ...ordered.slice(size * 2)];
  const used = new Set<string>();
  const picked: Word[] = [];
  for (const w of candidates) {
    if (picked.length >= size) break;
    const key = meaningKey(w);
    if (used.has(key)) continue;
    used.add(key);
    picked.push(w);
  }
  return shuffle(picked, rng);
}

/** Stor övning från Lekrummet: alla ord i de valda listorna, i slumpad ordning. */
export function buildListSession(lib: Library, wordIds: string[], rng: Rng = Math.random): Word[] {
  const unique = [...new Set(wordIds)].map((id) => lib.byId.get(id)).filter((w): w is Word => !!w);
  return shuffle(unique, rng);
}

/** Appens ordlista med handalfabetet. */
export const ALPHABET_LIST = 'n1_handalfabetet';

/** Handalfabetet (från Bokstavering): alla bokstäver i bokstavsordning, A–Ö. */
export function buildAlphabetSession(lib: Library): Word[] {
  const ids = lib.listById.get(ALPHABET_LIST)?.wordIds ?? [];
  return [...new Set(ids)]
    .map((id) => lib.byId.get(id))
    .filter((w): w is Word => !!w)
    .sort((a, b) => a.word.localeCompare(b.word, 'sv'));
}

/**
 * Fyra svarsalternativ till Se tecknet: rätt ord och tre andra med olika ordtext.
 * Alternativen tas i första hand från `pool` (ord man övar på), annars från `fallback`.
 */
export function pickChoices(correct: Word, pool: Word[], fallback: Word[], rng: Rng = Math.random, count = 4): Word[] {
  const texts = new Set([correct.word.toLowerCase()]);
  const keys = new Set([meaningKey(correct)]);
  const wrong: Word[] = [];
  for (const source of [shuffle(pool, rng), shuffle(fallback, rng)]) {
    for (const w of source) {
      if (wrong.length >= count - 1) break;
      const text = w.word.toLowerCase();
      const key = meaningKey(w);
      if (texts.has(text) || keys.has(key)) continue;
      texts.add(text);
      keys.add(key);
      wrong.push(w);
    }
  }
  return shuffle([correct, ...wrong], rng);
}
