import type { Word } from '../data/types';

export const MIN_SEARCH_LENGTH = 2;

export const normalize = (text: string) => text.toLocaleLowerCase('sv').trim().replace(/\s+/g, ' ');

/**
 * Sök bland orden. Ordning: exakt träff, ord som börjar med söktexten, ord där ett av orden börjar med
 * söktexten, ord som innehåller söktexten, och sist träffar i beskrivningen. Inom varje grupp kortare ord först.
 */
export function searchWords(words: Word[], query: string): Word[] {
  const q = normalize(query);
  if (q.length < MIN_SEARCH_LENGTH) return [];
  const hits: { w: Word; rank: number }[] = [];
  for (const w of words) {
    const text = w.word.toLocaleLowerCase('sv');
    let rank = -1;
    if (text === q) rank = 0;
    else if (text.startsWith(q)) rank = 1;
    else if (text.includes(' ' + q) || text.includes('-' + q)) rank = 2;
    else if (text.includes(q)) rank = 3;
    else if (w.description && w.description.toLocaleLowerCase('sv').includes(q)) rank = 4;
    if (rank >= 0) hits.push({ w, rank });
  }
  return hits
    .sort((a, b) => a.rank - b.rank || a.w.word.length - b.w.word.length || a.w.word.localeCompare(b.w.word, 'sv'))
    .map((h) => h.w);
}

/** Sortera ord alfabetiskt, men tal i nummerordning (1, 2, 10). */
export const compareWords = (a: Word, b: Word) => a.word.localeCompare(b.word, 'sv', { numeric: true });
