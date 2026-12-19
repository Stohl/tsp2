/**
 * Sammanställningar för startsidan och ordlistorna.
 */
import { trackOf, type Library, type Track, type WordList } from '../data/types';
import type { Level, WordProgress } from './learning';

export const levelOf = (progress: Record<string, WordProgress>, id: string): Level => progress[id]?.level ?? 0;

export function countLevels(lib: Library, progress: Record<string, WordProgress>) {
  let learning = 0;
  let learned = 0;
  for (const [id, p] of Object.entries(progress)) {
    if (!lib.byId.has(id)) continue;
    if (p.level === 1) learning++;
    else if (p.level === 2) learned++;
  }
  return { learning, learned };
}

export function listStatus(list: { wordIds: string[] }, progress: Record<string, WordProgress>) {
  let unmarked = 0;
  let learning = 0;
  let learned = 0;
  for (const id of list.wordIds) {
    const l = levelOf(progress, id);
    if (l === 2) learned++;
    else if (l === 1) learning++;
    else unmarked++;
  }
  return { unmarked, learning, learned, total: list.wordIds.length };
}

/** Ordlistor där alla ord är lärda (Fortsättning räknas inte). Med `track` bara listor i den delen. */
export function completedLists(lib: Library, progress: Record<string, WordProgress>, track?: Track) {
  const counted = lib.lists.filter(
    (l) => l.difficulty !== 'fortsattning' && l.wordIds.length > 0 && (!track || trackOf(l) === track),
  );
  const done = counted.filter((l) => l.wordIds.every((id) => levelOf(progress, id) === 2)).length;
  return { done, total: counted.length };
}

/**
 * Nästa ordlistor på tur: de med lägst prioritet som har ord man inte markerat än.
 * Listor man har markerat med Vänta (`waiting`) hoppas över. Med `track` bara listor i den delen.
 */
export function nextLists(
  lib: Library,
  progress: Record<string, WordProgress>,
  count = 2,
  waiting: readonly string[] = [],
  track?: Track,
): WordList[] {
  return lib.lists
    .filter((l) => !track || trackOf(l) === track)
    .filter((l) => !waiting.includes(l.id) && l.wordIds.some((id) => levelOf(progress, id) === 0))
    .slice(0, count);
}

/** Har man färre än så här många ord att lära sig föreslås nya ordlistor. */
export const SUGGEST_BELOW = 20;
