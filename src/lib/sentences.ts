/**
 * Meningar: en mening blir tillgänglig när alla ord i den är lärda.
 */
import type { Phrase } from '../data/types';
import { shuffle, type Rng } from './random';

/** 1–4 = N1–N4, 0 = utan nivå */
export const SENTENCE_LEVELS = [1, 2, 3, 4, 0] as const;
export const levelLabel = (level: number) => (level ? `Nivå ${level}` : 'Utan nivå');
export const SENTENCE_SESSION_SIZE = 10;

export function availablePhrases(phrases: Phrase[], learned: Set<string>): Phrase[] {
  return phrases.filter((p) => p.words.length > 0 && p.words.every((id) => learned.has(id)));
}

/**
 * Tio meningar: i första hand sådana man svarat fel på (75 %), sedan sådana man svarat rätt på (25 %),
 * sedan nya. Räcker det inte fylls det på med resten.
 */
export function buildSentenceSession(
  available: Phrase[],
  results: Record<string, boolean>,
  rng: Rng = Math.random,
  size = SENTENCE_SESSION_SIZE,
): Phrase[] {
  const target = Math.min(size, available.length);
  const wrongTarget = Math.floor(target * 0.75);
  const rightTarget = target - wrongTarget;

  const wrong = shuffle(available.filter((p) => results[p.id] === false), rng);
  const right = shuffle(available.filter((p) => results[p.id] === true), rng);
  const fresh = shuffle(available.filter((p) => results[p.id] === undefined), rng);

  const picked = new Set<Phrase>([...wrong.slice(0, wrongTarget), ...right.slice(0, rightTarget)]);
  for (const p of [...fresh, ...wrong, ...right]) {
    if (picked.size >= target) break;
    picked.add(p);
  }
  return shuffle([...picked], rng);
}

/**
 * De ord som skulle låsa upp flest meningar med nivå (N1–N4) där bara ett ord saknas.
 */
export function wordsThatUnlockMost(phrases: Phrase[], learned: Set<string>, limit = 3): { wordId: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const p of phrases) {
    if (!p.level || p.words.length === 0) continue;
    let missing: string | null = null;
    let missingCount = 0;
    for (const id of p.words) {
      if (!learned.has(id)) {
        missing = id;
        if (++missingCount > 1) break;
      }
    }
    if (missingCount === 1 && missing) counts.set(missing, (counts.get(missing) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([wordId, count]) => ({ wordId, count }))
    .sort((a, b) => b.count - a.count || a.wordId.localeCompare(b.wordId))
    .slice(0, limit);
}
