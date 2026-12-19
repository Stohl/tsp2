/**
 * Format på datafilerna i public/data/. Filerna byggs av scripts/build-data.ts.
 * Raderna är arrayer i stället för objekt för att hålla nere storleken (19 000 ord).
 * src/data/load.ts översätter dem till de läsbara typerna i src/data/types.ts.
 */

/** Nivåerna i delen Teckenspråk, och 'barn' för delen Tecken med barn (TAKK) */
export type Difficulty = 'nyborjare' | 'lite_erfaren' | 'erfaren' | 'proffs' | 'fortsattning' | 'barn';

/**
 * Ett ord:
 * [id, ord, beskrivning, video, ordklass-index (-1 = saknas), ämnes-index, betydelsegrupp (0 = ingen)]
 *
 * video är antingen en slug (standardversion), [slug, version] eller ['', hel sökväg].
 */
export type RawWordRow = [
  id: string,
  word: string,
  description: string,
  video: string | [string, string],
  wordClass: number,
  subjects: number[],
  meaningGroup: number,
];

export interface WordsFile {
  subjects: string[];
  wordClasses: string[];
  words: RawWordRow[];
}

/** En fras/mening: [id, text, videosökväg under /movies/, nivå (0 = ingen, 1–4 = N1–N4), ord i meningen, huvudord] */
export type RawPhraseRow = [id: string, text: string, video: string, level: number, words: string[], mainWord: string];
export type PhrasesFile = RawPhraseRow[];

/** Detaljer för ord, uppdelade i filer efter de två första siffrorna i id:t. */
export type DetailsFile = Record<
  string,
  {
    /** formbeskrivning */
    f?: string;
    /** exempelmeningar: [fras-id, text, videosökväg under /movies/] */
    e?: [string, string, string][];
    /** förekomster: [källa, antal] */
    o?: [string, number][];
    /** kommentarer */
    k?: string[];
    /** alternativa betydelser (ord-id) */
    a?: string[];
  }
>;

export type ListsFile = {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  priority: number;
  wordIds: string[];
}[];

export type KorpusIndexFile = {
  id: string;
  title: string;
  /** En video per kameravinkel (två för samtal, en för berättelser) */
  videos: string[];
  signers: number;
  /** ungefärlig längd i sekunder (sista annoteringen) */
  duration: number;
  words: string[];
}[];

/** En berättelse: t = nivåer (tiers), a = annoteringar [nivå-index, start, slut, text] sorterade på start */
export interface KorpusFile {
  t: string[];
  a: [tier: number, start: number, end: number, text: string][];
}
