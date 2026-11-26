import { createContext, useContext, useEffect, useState } from 'react';
import type { Library, Phrase, Story } from './types';
import { loadPhrases, loadStories } from './load';

export const LibraryContext = createContext<Library | null>(null);

/** Ord och ordlistor. Finns alltid när appen väl visas (App väntar på laddningen). */
export function useLibrary(): Library {
  const lib = useContext(LibraryContext);
  if (!lib) throw new Error('useLibrary måste användas inuti LibraryContext');
  return lib;
}

export type AsyncState<T> = { data: T | null; error: string | null; retry: () => void };

/** Kör en laddare och returnera resultatet när det finns. */
export function useAsync<T>(load: () => Promise<T>, deps: unknown[] = []): AsyncState<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setError(null);
    load()
      .then((d) => alive && setData(d))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt]);

  return { data, error, retry: () => setAttempt((a) => a + 1) };
}

export const usePhrases = () => useAsync<Phrase[]>(loadPhrases);
export const useStories = () => useAsync<Story[]>(loadStories);
