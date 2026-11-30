import { useRef } from 'react';

/**
 * Skydd mot oavsiktliga tryck: när en ny fråga visas ignoreras tryck en kort stund,
 * så att ett tryck som var menat för förra frågan inte råkar svara på nästa.
 * Komponenten monteras om för varje fråga (key = ordets id), eller så anges `resetKey` (t.ex. ordets id)
 * så startar skyddet om när den ändras.
 */
export function useTapGuard(ms = 500, resetKey?: unknown) {
  const shownAt = useRef(performance.now());
  const lastKey = useRef(resetKey);
  if (lastKey.current !== resetKey) {
    lastKey.current = resetKey;
    shownAt.current = performance.now();
  }
  return () => performance.now() - shownAt.current >= ms;
}
