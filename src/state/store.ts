/**
 * All sparad data på ett ställe. Hela appen läser och skriver härifrån, så alla vyer är alltid överens.
 * Sparas i webbläsarens localStorage under nyckeln "tsp-skolan".
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { recordAnswer, type ActivityLog } from '../lib/activity';
import type { Track } from '../data/types';
import {
  applyAnswer,
  learnAlong,
  markLearned as markLearnedRule,
  setLevel as setLevelRule,
  type Level,
  type LearningSystem,
  type WordProgress,
} from '../lib/learning';

export type Theme = 'system' | 'light' | 'dark';

export interface Settings {
  theme: Theme;
  /** Föreslå nya ordlistor när det finns få ord kvar att lära sig */
  askForLists: boolean;
  /** Startsidan visar nya och repeterade tecken senaste veckan, och föreslår Repetera vid veckomålet */
  weeklyGoal: boolean;
  /** Vilken del av ordlistorna man följer: Teckenspråk eller Tecken med barn */
  track: Track;
  /** Antal lärda ord som repeteras i varje omgång (0–5) */
  reviewCount: number;
  /** Sekunder innan videon visas i Teckna själv (0–5) */
  countdown: number;
  /** Visa videon direkt första gången man ser ett ord */
  skipCountdownFirstTime: boolean;
  system: LearningSystem;
  /** Dölj ansiktet i bokstaveringsvideor, så att man inte läser ordet på munnen */
  maskMouthSpelling: boolean;
  /** Meningar: fyll i luckor (annars visas hela meningen och man bedömer själv) */
  sentenceCloze: boolean;
  /** Meningar: videons hastighet (1, 0,75 eller 0,5) */
  sentenceSpeed: number;
  /** Tecken för tecken: videons hastighet */
  signRowSpeed: number;
  /** Se tecknet: spela videon om och om igen tills man svarar (annars en gång) */
  choiceLoop: boolean;
  /** Handalfabetet i Se tecknet: svara med mobilens tangentbord i stället för bokstavsknapparna */
  alphabetKeyboard: boolean;
}

export interface CustomList {
  id: string;
  name: string;
  description: string;
  wordIds: string[];
  createdAt: string;
}

export interface ListStats {
  lastPracticed: string;
  lastCorrect: number;
  lastTotal: number;
  totalCorrect: number;
  totalAnswers: number;
  sessions: number;
}

export interface StoryView {
  left: string[];
  right: string[];
  leftSticky: boolean;
  rightSticky: boolean;
  /** Gissa-läget: översättningen döljs och videon pausar efter varje replik */
  hideTranslations: boolean;
  /** Berättelselistan: visa berättelser med 1 eller 2 tecknare, 0 = alla */
  signers: number;
}

export interface SavedData {
  words: Record<string, WordProgress>;
  settings: Settings;
  customLists: CustomList[];
  listStats: Record<string, ListStats>;
  /** Avklarade bokstaveringsrutor */
  spellingDone: string[];
  /** Ordlistor markerade med Vänta: de föreslås inte på startsidan */
  waitingLists: string[];
  /** Meningar: true = förstod, false = behöver öva mer */
  sentences: Record<string, boolean>;
  /** Berättelse-id → datum (ÅÅÅÅ-MM-DD) när den senast öppnades */
  storiesWatched: Record<string, string>;
  storyView: StoryView;
  guideSeen: boolean;
  /** Handalfabetet under Bokstavering: senaste hela omgången per övning */
  alphabetResults: Partial<Record<'teckna' | 'se', AlphabetResult>>;
  /** Handalfabetet i Se tecknet: de tio snabbaste hela omgångarna, snabbast först */
  alphabetTimes: AlphabetTime[];
  /** Dagbok: nya och repeterade tecken per dag (se lib/activity) */
  activity: ActivityLog;
}

export interface AlphabetTime {
  /** Total tid i millisekunder, inklusive straffet per fel (ALPHABET_PENALTY_MS) */
  ms: number;
  errors: number;
  /** ÅÅÅÅ-MM-DD */
  date: string;
}

/** Antal platser på topplistan för handalfabetet */
export const ALPHABET_TOP = 10;
/** Tid som läggs till för varje fel i handalfabetet (Se tecknet) */
export const ALPHABET_PENALTY_MS = 3000;

export interface AlphabetResult {
  correct: number;
  total: number;
  /** ÅÅÅÅ-MM-DD */
  date: string;
}

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  askForLists: true,
  weeklyGoal: true,
  track: 'teckensprak',
  reviewCount: 2,
  countdown: 3,
  skipCountdownFirstTime: false,
  system: 'points',
  maskMouthSpelling: true,
  sentenceCloze: true,
  sentenceSpeed: 1,
  signRowSpeed: 1,
  choiceLoop: false,
  alphabetKeyboard: false,
};

/** Standard: översättningen för tecknare 1 till vänster och tecknare 2 till höger. */
export const DEFAULT_STORY_VIEW: StoryView = {
  left: ['Översättning S1'],
  right: ['Översättning S2'],
  leftSticky: true,
  rightSticky: true,
  hideTranslations: false,
  signers: 1,
};

/** Standard före version 2, för att kunna byta ut den hos den som aldrig ändrat den. */
const OLD_STORY_VIEW = { left: ['Glosa_DH S1', 'Glosa_NonDH S1'], right: ['Översättning S1'], leftSticky: false, rightSticky: true };

const initialData = (): SavedData => ({
  words: {},
  settings: { ...DEFAULT_SETTINGS },
  customLists: [],
  listStats: {},
  spellingDone: [],
  waitingLists: [],
  sentences: {},
  storiesWatched: {},
  storyView: { ...DEFAULT_STORY_VIEW },
  guideSeen: false,
  alphabetResults: {},
  alphabetTimes: [],
  activity: {},
});

interface Actions {
  /** Svar i Teckna själv / Se tecknet. `related` = ordets varianter, som följer med när ordet blir lärt. */
  answer: (wordId: string, correct: boolean, related: string[]) => { becameLearned: boolean };
  /** "Jag kan det redan". Ordets varianter (`related`) följer med till Kan. */
  markLearned: (wordId: string, related: string[]) => void;
  /** Sätt nivå för ett eller flera ord. Utan `points` används standardreglerna (se lib/learning). */
  setLevel: (wordIds: string[], level: Level, points?: number) => void;
  /**
   * Lägg ord i Lär mig. Ord som redan är i Kan eller redan finns där lämnas orörda.
   * Med `first` hamnar orden först i kön.
   */
  addToLearning: (wordIds: string[], options?: { first?: boolean }) => number;
  updateSettings: (patch: Partial<Settings>) => void;
  saveCustomList: (list: Omit<CustomList, 'id' | 'createdAt'> & { id?: string }) => CustomList;
  deleteCustomList: (id: string) => void;
  recordListSession: (listIds: string[], correct: number, total: number) => void;
  setSpellingDone: (boxId: string) => void;
  /** Vänta: listan föreslås inte på startsidan förrän man väljer något annat för den */
  setListWaiting: (listId: string, waiting: boolean) => void;
  /** Handalfabetet: spara resultatet av en hel omgång */
  recordAlphabet: (mode: 'teckna' | 'se', correct: number, total: number) => void;
  /** Handalfabetet i Se tecknet: spara tiden för en hel omgång. Ger platsen på topplistan (0 = första), eller -1. */
  recordAlphabetTime: (ms: number, errors: number) => number;
  /** Glöm framstegen för ord (bokstäverna hör inte till Lär mig/Kan). Gör inget om inget av dem finns. */
  forgetWords: (wordIds: Iterable<string>) => void;
  setSentenceResult: (phraseId: string, understood: boolean) => void;
  markStoryWatched: (id: string) => void;
  updateStoryView: (patch: Partial<StoryView>) => void;
  setGuideSeen: () => void;
  importData: (data: unknown) => void;
  resetAll: () => void;
}

export type Store = SavedData & Actions;

const today = () => new Date().toISOString().slice(0, 10);

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...initialData(),

      answer: (wordId, correct, related) => {
        const { words, settings, activity } = get();
        const now = new Date();
        const outcome = applyAnswer(words[wordId], correct, settings.system, now);
        const log = recordAnswer(activity, wordId, words[wordId], now);
        const next = { ...words, [wordId]: outcome.progress };
        // Varianter av ordet blir lärda samtidigt: det räcker att öva på en av dem
        if (outcome.becameLearned) {
          for (const id of related) {
            if (next[id]?.level !== 2) next[id] = learnAlong(next[id], settings.system, now);
          }
        }
        set({ words: next, activity: log });
        return { becameLearned: outcome.becameLearned };
      },

      markLearned: (wordId, related) => {
        const { words, settings } = get();
        const now = new Date();
        const next = { ...words, [wordId]: markLearnedRule(words[wordId], settings.system, now) };
        for (const id of related) {
          if (next[id]?.level !== 2) next[id] = learnAlong(next[id], settings.system, now);
        }
        set({ words: next });
      },

      setLevel: (wordIds, level, points) => {
        const words = { ...get().words };
        for (const id of wordIds) words[id] = setLevelRule(words[id], level, points);
        set({ words });
      },

      addToLearning: (wordIds, options) => {
        const words = { ...get().words };
        const now = new Date().toISOString();
        let added = 0;
        for (const id of new Set(wordIds)) {
          const p = words[id];
          if (p && p.level !== 0) continue;
          words[id] = { ...setLevelRule(p, 1, p?.points ?? 0), ...(options?.first ? { last: now } : {}) };
          added++;
        }
        set({ words });
        return added;
      },

      updateSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),

      saveCustomList: (list) => {
        const lists = get().customLists;
        const existing = list.id ? lists.find((l) => l.id === list.id) : undefined;
        const saved: CustomList = {
          id: existing?.id ?? `egen-${Date.now().toString(36)}`,
          createdAt: existing?.createdAt ?? new Date().toISOString(),
          name: list.name.trim(),
          description: list.description.trim(),
          wordIds: [...new Set(list.wordIds)],
        };
        set({ customLists: existing ? lists.map((l) => (l.id === saved.id ? saved : l)) : [...lists, saved] });
        return saved;
      },

      deleteCustomList: (id) => {
        const { [id]: _removed, ...listStats } = get().listStats;
        set({ customLists: get().customLists.filter((l) => l.id !== id), listStats });
      },

      recordListSession: (listIds, correct, total) => {
        if (total === 0) return;
        const listStats = { ...get().listStats };
        const now = new Date().toISOString();
        for (const id of listIds) {
          const prev = listStats[id];
          listStats[id] = {
            lastPracticed: now,
            lastCorrect: correct,
            lastTotal: total,
            totalCorrect: (prev?.totalCorrect ?? 0) + correct,
            totalAnswers: (prev?.totalAnswers ?? 0) + total,
            sessions: (prev?.sessions ?? 0) + 1,
          };
        }
        set({ listStats });
      },

      setSpellingDone: (boxId) => {
        const done = get().spellingDone;
        if (!done.includes(boxId)) set({ spellingDone: [...done, boxId] });
      },

      setListWaiting: (listId, waiting) => {
        const lists = get().waitingLists.filter((id) => id !== listId);
        set({ waitingLists: waiting ? [...lists, listId] : lists });
      },

      recordAlphabet: (mode, correct, total) =>
        set({ alphabetResults: { ...get().alphabetResults, [mode]: { correct, total, date: today() } } }),

      recordAlphabetTime: (ms, errors) => {
        const entry: AlphabetTime = { ms, errors, date: today() };
        const list = [...get().alphabetTimes, entry].sort((a, b) => a.ms - b.ms).slice(0, ALPHABET_TOP);
        set({ alphabetTimes: list });
        return list.indexOf(entry);
      },

      forgetWords: (wordIds) => {
        const words = get().words;
        const present = [...wordIds].filter((id) => id in words);
        if (present.length === 0) return;
        const next = { ...words };
        for (const id of present) delete next[id];
        set({ words: next });
      },

      setSentenceResult: (phraseId, understood) => set({ sentences: { ...get().sentences, [phraseId]: understood } }),

      markStoryWatched: (id) => set({ storiesWatched: { ...get().storiesWatched, [id]: today() } }),

      updateStoryView: (patch) => set({ storyView: { ...get().storyView, ...patch } }),

      setGuideSeen: () => set({ guideSeen: true }),

      importData: (data) => set(parseImport(data)),

      resetAll: () => set(initialData()),
    }),
    {
      name: 'tsp-skolan',
      version: 4,
      migrate: (persisted, version) => {
        const p = (persisted ?? {}) as Partial<SavedData>;
        // Version 2: ny standard för berättelsernas kolumner, om man hade kvar den gamla
        if (version < 2 && p.storyView) {
          const v = p.storyView;
          const same = (a: string[] = [], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);
          if (same(v.left, OLD_STORY_VIEW.left) && same(v.right, OLD_STORY_VIEW.right)) {
            p.storyView = { ...v, ...DEFAULT_STORY_VIEW, hideTranslations: v.hideTranslations ?? false };
          }
        }
        // Version 3: "Visa videon direkt för nya ord" är avstängd från början (den var förvirrande)
        if (version < 3 && p.settings) p.settings = { ...p.settings, skipCountdownFirstTime: false };
        // Version 4: fel i handalfabetet ger 3 s i stället för 1 s, så äldre tider räknas om för att kunna jämföras
        if (version < 4 && Array.isArray(p.alphabetTimes)) {
          p.alphabetTimes = (p.alphabetTimes as AlphabetTime[])
            .map((t) => ({ ...t, ms: t.ms + t.errors * (ALPHABET_PENALTY_MS - 1000) }))
            .sort((a, b) => a.ms - b.ms);
        }
        return p as SavedData;
      },
      storage: createJSONStorage(() => localStorage),
      partialize: (s): SavedData => ({
        words: s.words,
        settings: s.settings,
        customLists: s.customLists,
        listStats: s.listStats,
        spellingDone: s.spellingDone,
        waitingLists: s.waitingLists,
        sentences: s.sentences,
        storiesWatched: s.storiesWatched,
        storyView: s.storyView,
        guideSeen: s.guideSeen,
        alphabetResults: s.alphabetResults,
        alphabetTimes: s.alphabetTimes,
        activity: s.activity,
      }),
      // Nya inställningar som inte fanns när datan sparades får sina standardvärden
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<SavedData>;
        return {
          ...current,
          ...p,
          settings: { ...DEFAULT_SETTINGS, ...p.settings },
          storyView: { ...DEFAULT_STORY_VIEW, ...p.storyView },
        };
      },
    },
  ),
);

/** Den sparade datan som ett objekt, för export. */
export function exportData(): SavedData & { app: string; exported: string } {
  const s = useStore.getState();
  return {
    app: 'tsp-skolan',
    exported: new Date().toISOString(),
    words: s.words,
    settings: s.settings,
    customLists: s.customLists,
    listStats: s.listStats,
    spellingDone: s.spellingDone,
    waitingLists: s.waitingLists,
    sentences: s.sentences,
    storiesWatched: s.storiesWatched,
    storyView: s.storyView,
    guideSeen: s.guideSeen,
    alphabetResults: s.alphabetResults,
    alphabetTimes: s.alphabetTimes,
    activity: s.activity,
  };
}

/** Kontrollera en importerad fil. Kastar ett fel med en förklaring om filen inte går att använda. */
export function parseImport(data: unknown): SavedData {
  if (!data || typeof data !== 'object' || !('words' in data) || typeof (data as SavedData).words !== 'object') {
    throw new Error('Filen innehåller inga framsteg från TSP Skolan.');
  }
  const d = data as Partial<SavedData>;
  const base = initialData();
  return {
    words: d.words ?? base.words,
    settings: { ...DEFAULT_SETTINGS, ...d.settings },
    customLists: Array.isArray(d.customLists) ? d.customLists : base.customLists,
    listStats: d.listStats ?? base.listStats,
    spellingDone: Array.isArray(d.spellingDone) ? d.spellingDone : base.spellingDone,
    waitingLists: Array.isArray(d.waitingLists) ? d.waitingLists : base.waitingLists,
    sentences: d.sentences ?? base.sentences,
    storiesWatched: d.storiesWatched ?? base.storiesWatched,
    storyView: { ...DEFAULT_STORY_VIEW, ...d.storyView },
    guideSeen: d.guideSeen ?? true,
    alphabetResults: d.alphabetResults ?? base.alphabetResults,
    alphabetTimes: Array.isArray(d.alphabetTimes) ? d.alphabetTimes : base.alphabetTimes,
    activity: d.activity && typeof d.activity === 'object' ? d.activity : base.activity,
  };
}

/** Nivå för ett ord (0 om ordet aldrig markerats). */
export const useLevel = (wordId: string): Level => useStore((s) => s.words[wordId]?.level ?? 0);
