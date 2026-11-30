import type { DetailsFile, KorpusFile, KorpusIndexFile, ListsFile, PhrasesFile, WordsFile } from './format';
import type { Library, Phrase, Story, StoryTranscript, Word, WordDetails, WordList } from './types';

export const LEXIKON_URL = 'https://teckensprakslexikon.su.se';
export const KORPUS_URL = 'https://teckensprakskorpus.su.se';
const DEFAULT_VIDEO_VERSION = '2023-01-01';

/** Ändras när datafilerna byggs om, så att webbläsaren inte använder gamla kopior. */
const DATA_VERSION = '6';

const dataUrl = (path: string) => `${import.meta.env.BASE_URL}data/${path}?v=${DATA_VERSION}`;

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(dataUrl(path));
  if (!res.ok) throw new Error(`Kunde inte hämta ${path} (${res.status})`);
  return (await res.json()) as T;
}

/** Kör en laddning bara en gång och ge alla som frågar samma svar. Misslyckade försök kan göras om. */
function once<T>(load: () => Promise<T>) {
  let promise: Promise<T> | null = null;
  return () => {
    promise ??= load().catch((err) => {
      promise = null;
      throw err;
    });
    return promise;
  };
}

export function wordVideoUrl(id: string, video: string | [string, string]): string {
  if (typeof video === 'string') return `${LEXIKON_URL}/movies/${id.slice(0, 2)}/${video}-${id}-tecken.mp4?v=${DEFAULT_VIDEO_VERSION}`;
  const [slug, rest] = video;
  if (!slug) return LEXIKON_URL + rest;
  return `${LEXIKON_URL}/movies/${id.slice(0, 2)}/${slug}-${id}-tecken.mp4?v=${rest}`;
}

export const lexikonWordUrl = (id: string) => `${LEXIKON_URL}/ord/${id}`;

// ------------------------------------------------------------------ Ord och ordlistor

export const loadLibrary = once(async (): Promise<Library> => {
  const [wordsFile, listsFile] = await Promise.all([fetchJson<WordsFile>('words.json'), fetchJson<ListsFile>('lists.json')]);
  return buildLibrary(wordsFile, listsFile);
});

export function buildLibrary(wordsFile: WordsFile, listsFile: ListsFile): Library {
  const words: Word[] = wordsFile.words.map(([id, word, description, video, wordClass, subjects, meaningGroup]) => ({
    id,
    word,
    description,
    video: wordVideoUrl(id, video),
    wordClass: wordClass >= 0 ? wordsFile.wordClasses[wordClass] : undefined,
    subjects,
    meaningGroup,
  }));

  const byId = new Map(words.map((w) => [w.id, w]));
  const alphabetSubject = wordsFile.subjects.indexOf('Handalfabetet');
  const alphabet = words
    .filter((w) => w.subjects.includes(alphabetSubject))
    .sort((a, b) => a.word.localeCompare(b.word, 'sv'));
  const letterIds = new Set(alphabet.map((w) => w.id));

  const wordsBySubject = new Map<number, Word[]>();
  const variantsByText = new Map<string, Word[]>();
  const meaningGroups = new Map<number, Word[]>();
  for (const w of words) {
    for (const s of w.subjects) push(wordsBySubject, s, w);
    // Bokstäverna är inte varianter av andra ord (lexikonet grupperar t.ex. bokstaven I med prepositionen "i")
    if (letterIds.has(w.id)) continue;
    push(variantsByText, w.word.toLowerCase(), w);
    if (w.meaningGroup) push(meaningGroups, w.meaningGroup, w);
  }

  // Bokstäverna tas bort ur ordlistorna (de övas under Bokstavering), och listor som blir tomma försvinner
  const lists: WordList[] = listsFile
    .map((l) => ({ ...l, wordIds: l.wordIds.filter((id) => byId.has(id) && !letterIds.has(id)) }))
    .filter((l) => l.wordIds.length > 0);
  const listById = new Map(lists.map((l) => [l.id, l]));
  const priorityByWord = new Map<string, number>();
  for (const l of lists) {
    for (const id of l.wordIds) {
      const p = priorityByWord.get(id);
      if (p === undefined || l.priority < p) priorityByWord.set(id, l.priority);
    }
  }

  const spellingSubject = wordsFile.subjects.indexOf('Verktyg - Bokstavering - Bokstaverade ord');
  const spellingWords = spellingSubject >= 0 ? wordsBySubject.get(spellingSubject) ?? [] : [];

  return {
    words,
    byId,
    subjects: wordsFile.subjects,
    wordsBySubject,
    variantsByText,
    meaningGroups,
    lists,
    listById,
    priorityByWord,
    spellingWords,
    alphabet,
    letterIds,
  };
}

function push<K, V>(map: Map<K, V[]>, key: K, value: V) {
  const list = map.get(key);
  if (list) list.push(value);
  else map.set(key, [value]);
}

/** Alla varianter av ett ord (samma ordtext), med ordet självt först. */
export function variantsOf(lib: Library, word: Word): Word[] {
  if (lib.letterIds.has(word.id)) return [word];
  const all = lib.variantsByText.get(word.word.toLowerCase()) ?? [word];
  return [word, ...all.filter((w) => w.id !== word.id)];
}

/**
 * Ord som räknas som samma ord vid inlärning: ord med samma betydelse enligt lexikonet,
 * annars ord med samma ordtext. Ordet självt ingår inte.
 */
export function relatedWords(lib: Library, word: Word): Word[] {
  if (lib.letterIds.has(word.id)) return [];
  const group = word.meaningGroup ? lib.meaningGroups.get(word.meaningGroup) : lib.variantsByText.get(word.word.toLowerCase());
  return (group ?? []).filter((w) => w.id !== word.id);
}

/**
 * Ordet och dess varianter som ännu inte är i Kan. Används när ett ord markeras som Kan:
 * varianterna är ofta nästan likadana, så de följer med.
 */
export function withVariantsNotKnown(lib: Library, wordIds: string[], progress: Record<string, { level: number } | undefined>): string[] {
  const ids = new Set<string>();
  for (const id of wordIds) {
    const word = lib.byId.get(id);
    if (!word) continue;
    for (const w of [word, ...relatedWords(lib, word)]) if (progress[w.id]?.level !== 2) ids.add(w.id);
  }
  return [...ids];
}

/** Nyckel som är lika för ord som räknas som samma ord (se relatedWords). */
export function meaningKey(word: Word): string {
  return word.meaningGroup ? `g${word.meaningGroup}` : `t${word.word.toLowerCase()}`;
}

// ------------------------------------------------------------------ Fraser

export const loadPhrases = once(async (): Promise<Phrase[]> => {
  const rows = await fetchJson<PhrasesFile>('phrases.json');
  return rows.map(([id, text, video, level, words, mainWord]) => ({
    id,
    text,
    video: video ? `${LEXIKON_URL}/movies/${video}` : '',
    level,
    words,
    mainWord,
  }));
});

// ------------------------------------------------------------------ Orddetaljer

const detailShards = new Map<string, Promise<DetailsFile>>();

export async function loadWordDetails(id: string): Promise<WordDetails> {
  const shard = id.slice(0, 2);
  let promise = detailShards.get(shard);
  if (!promise) {
    promise = fetchJson<DetailsFile>(`details/${shard}.json`);
    detailShards.set(shard, promise);
    promise.catch(() => detailShards.delete(shard));
  }
  const d = (await promise)[id] ?? {};
  return {
    form: d.f,
    examples: (d.e ?? []).map(([phraseId, text, video]) => ({ phraseId, text, video: video ? `${LEXIKON_URL}/movies/${video}` : '' })),
    occurrences: (d.o ?? []).map(([source, count]) => ({ source, count })),
    comments: d.k ?? [],
    alternatives: d.a ?? [],
  };
}

// ------------------------------------------------------------------ Berättelser

export const loadStories = once(async (): Promise<Story[]> => fetchJson<KorpusIndexFile>('korpus/index.json'));

export async function loadStoryTranscript(id: string): Promise<StoryTranscript> {
  const f = await fetchJson<KorpusFile>(`korpus/${encodeURIComponent(id)}.json`);
  return {
    tiers: f.t,
    annotations: f.a.map(([tier, start, end, text]) => ({ tier, start, end, text })),
  };
}
