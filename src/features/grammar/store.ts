/**
 * Grammatikens sparade data: lästa lektioner och resultat från övningarna. Ligger i en egen nyckel i localStorage
 * ("tsp-skolan-grammatik"), skild från resten av appens data, så att grammatiken inte påverkar något annat.
 */
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface GrammarResult {
  /** Bästa resultatet hittills, i procent */
  best: number;
  lastCorrect: number;
  lastTotal: number;
  lastPracticed: string;
}

interface GrammarState {
  /** Lektion → när den lästes första gången */
  read: Record<string, string>;
  results: Record<string, GrammarResult>;
  markRead: (lessonId: string) => void;
  saveResult: (lessonId: string, correct: number, total: number) => void;
}

export const useGrammar = create<GrammarState>()(
  persist(
    (set) => ({
      read: {},
      results: {},
      markRead: (lessonId) => set((s) => (s.read[lessonId] ? s : { read: { ...s.read, [lessonId]: new Date().toISOString() } })),
      saveResult: (lessonId, correct, total) =>
        set((s) => {
          if (total === 0) return s;
          const share = Math.round((correct / total) * 100);
          const before = s.results[lessonId];
          return {
            results: {
              ...s.results,
              [lessonId]: {
                best: Math.max(before?.best ?? 0, share),
                lastCorrect: correct,
                lastTotal: total,
                lastPracticed: new Date().toISOString(),
              },
            },
          };
        }),
    }),
    {
      name: 'tsp-skolan-grammatik',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ read: s.read, results: s.results }),
    },
  ),
);
