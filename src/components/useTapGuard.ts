import { useRef } from 'react';

/**
 * Skydd mot oavsiktliga tryck: när en ny fråga visas ignoreras tryck en kort stund,
 * så att ett tryck som var menat för förra frågan inte råkar svara på nästa.
 * Komponenten ska monteras om för varje fråga (key = ordets id).
 */
export function useTapGuard(ms = 500) {
  const shownAt = useRef(performance.now());
  return () => performance.now() - shownAt.current >= ms;
}
