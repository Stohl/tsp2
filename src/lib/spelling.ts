/**
 * Bokstavering: 3 hastigheter × 5 ordlängder = 15 rutor.
 */
import type { Word } from '../data/types';
import { shuffle, type Rng } from './random';

export const SPELLING_SPEEDS = [0.5, 0.75, 1] as const;
export type SpellingSpeed = (typeof SPELLING_SPEEDS)[number];

export interface SpellingRange {
  id: string;
  min: number;
  max: number;
  label: string;
}

export const SPELLING_RANGES: SpellingRange[] = [
  { id: '2-3', min: 2, max: 3, label: '2–3 bokstäver' },
  { id: '3-4', min: 3, max: 4, label: '3–4 bokstäver' },
  { id: '4-5', min: 4, max: 5, label: '4–5 bokstäver' },
  { id: '5-6', min: 5, max: 6, label: '5–6 bokstäver' },
  { id: '6-plus', min: 6, max: Infinity, label: '6 bokstäver eller fler' },
];

export const SPELLING_SESSION_SIZE = 10;
export const SPELLING_CHOICES = 8;

export const spellingBoxId = (speed: number, range: SpellingRange) => `${speed}x-${range.id}`;

export const speedLabel = (speed: number) => `${String(speed).replace('.', ',')}×`;

/** Antal bokstäver (mellanslag och bindestreck räknas inte). */
export const letterCount = (text: string) => text.replace(/[\s\-.]/g, '').length;

export const wordsInRange = (words: Word[], range: SpellingRange) =>
  words.filter((w) => {
    const n = letterCount(w.word);
    return n >= range.min && n <= range.max;
  });

export function buildSpellingSession(words: Word[], range: SpellingRange, rng: Rng = Math.random): Word[] {
  const seen = new Set<string>();
  const unique = shuffle(wordsInRange(words, range), rng).filter((w) => {
    const key = w.word.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  return unique.slice(0, SPELLING_SESSION_SIZE);
}

/** Hur lika två ord är: samma första/sista bokstav, samma bokstäver på samma plats och gemensamma bokstäver. */
export function similarity(a: string, b: string): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  let score = 0;
  if (x[0] === y[0]) score += 2;
  if (x[x.length - 1] === y[y.length - 1]) score += 2;
  const samePlace = new Set<string>();
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    if (x[i] === y[i]) {
      score += 1;
      samePlace.add(x[i]);
    }
  }
  for (const ch of new Set(x)) if (y.includes(ch) && !samePlace.has(ch)) score += 0.5;
  return score;
}

/**
 * Åtta svarsalternativ: rätt ord plus ord med samma eller nästan samma längd,
 * där upp till tre är särskilt lika det rätta ordet.
 */
export function spellingChoices(correct: Word, allWords: Word[], rng: Rng = Math.random, count = SPELLING_CHOICES): Word[] {
  const target = correct.word.toLowerCase();
  const len = letterCount(target);
  const texts = new Set([target]);
  const others = allWords.filter((w) => {
    const t = w.word.toLowerCase();
    if (texts.has(t)) return false;
    texts.add(t);
    return true;
  });

  const scored = (list: Word[]) => list.map((w) => ({ w, s: similarity(target, w.word) }));
  const sameLength = scored(others.filter((w) => letterCount(w.word) === len));
  const nearLength = scored(others.filter((w) => Math.abs(letterCount(w.word) - len) === 1));
  const anyLength = scored(others.filter((w) => Math.abs(letterCount(w.word) - len) > 1));

  const picked: Word[] = [];
  const add = (items: { w: Word }[], limit: number) => {
    for (const { w } of items) {
      if (picked.length >= limit) break;
      if (!picked.includes(w)) picked.push(w);
    }
  };
  const need = count - 1;
  add(
    shuffle(sameLength.filter((x) => x.s >= 3), rng),
    3,
  );
  add(shuffle(sameLength, rng), need);
  add(shuffle(nearLength, rng), need);
  add(
    [...anyLength].sort((a, b) => b.s - a.s),
    need,
  );
  return shuffle([correct, ...picked], rng);
}
