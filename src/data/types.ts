import type { Difficulty } from './format';

export type { Difficulty };

export interface Word {
  id: string;
  /** Ordet på svenska, t.ex. "hund" */
  word: string;
  /** Förtydligande när ordet har flera betydelser, t.ex. "djur" */
  description: string;
  /** Fullständig adress till videon */
  video: string;
  wordClass?: string;
  subjects: number[];
  /** Ord med samma betydelse har samma nummer. 0 = ingen grupp. */
  meaningGroup: number;
}

export interface Phrase {
  id: string;
  text: string;
  video: string;
  /** 0 = utan nivå, 1–4 = meningsnivå N1–N4 */
  level: number;
  /** Ord (id) som ingår i meningen */
  words: string[];
  /** Ordet som meningen är exempel för */
  mainWord: string;
}

export interface WordList {
  id: string;
  name: string;
  description: string;
  difficulty: Difficulty;
  /** Lägre = tidigare i inlärningsordningen */
  priority: number;
  wordIds: string[];
}

export interface WordDetails {
  form?: string;
  examples: { phraseId: string; text: string; video: string }[];
  occurrences: { source: string; count: number }[];
  comments: string[];
  alternatives: string[];
}

export interface Story {
  id: string;
  title: string;
  /** En video per kameravinkel. Samtal har två, berättelser en. */
  videos: string[];
  signers: number;
  duration: number;
  words: string[];
}

export interface StoryTranscript {
  tiers: string[];
  annotations: { tier: number; start: number; end: number; text: string }[];
}

/** Allt som laddas vid start, med färdiga uppslagstabeller. */
export interface Library {
  words: Word[];
  byId: Map<string, Word>;
  subjects: string[];
  /** ämnes-index → ord */
  wordsBySubject: Map<number, Word[]>;
  /** gemen ordtext → alla varianter med samma text */
  variantsByText: Map<string, Word[]>;
  /** betydelsegrupp → ord */
  meaningGroups: Map<number, Word[]>;
  lists: WordList[];
  listById: Map<string, WordList>;
  /** ord-id → lägsta prioritet bland ordlistorna ordet finns i */
  priorityByWord: Map<string, number>;
  spellingWords: Word[];
  /**
   * Handalfabetet (ämnet "Handalfabetet" i lexikonet), A–Ö. Bokstäverna övas bara under Bokstavering och hör inte
   * till Lär mig/Kan: de finns inte i ordlistorna och räknas inte som varianter av andra ord.
   */
  alphabet: Word[];
  letterIds: Set<string>;
}

/**
 * Ordlistornas två delar: Teckenspråk (för den som vill lära sig teckenspråk) och Tecken med barn
 * (tecken som stöd, TAKK, för föräldrar och små barn). Valet styr vilka listor startsidan föreslår och veckomålet.
 * Samma ord har samma framsteg i båda delarna.
 */
export type Track = 'teckensprak' | 'barn';

export const TRACKS: { id: Track; label: string; description: string }[] = [
  { id: 'teckensprak', label: 'Teckenspråk', description: 'För dig som vill lära dig svenskt teckenspråk.' },
  { id: 'barn', label: 'Tecken med barn', description: 'Tecken som stöd (TAKK) för föräldrar och små barn.' },
];

/** Vilken del en ordlista hör till */
export const trackOf = (list: { difficulty: Difficulty }): Track => (list.difficulty === 'barn' ? 'barn' : 'teckensprak');

/** Nivåerna i delen Teckenspråk */
export const DIFFICULTIES: { id: Difficulty; label: string; description: string }[] = [
  { id: 'nyborjare', label: 'Nivå 1', description: 'De allra vanligaste orden' },
  { id: 'lite_erfaren', label: 'Nivå 2', description: 'Vardagsbegrepp' },
  { id: 'erfaren', label: 'Nivå 3', description: 'Abstraktare ord och fler rörelsemoment' },
  { id: 'proffs', label: 'Nivå 4', description: 'Komplexa handformer eller mindre vanliga ord' },
  { id: 'fortsattning', label: 'Fortsättning', description: 'Avancerade och specialiserade ord' },
];
