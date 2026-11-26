import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';

interface VideoProps {
  src: string;
  /** Spela om och om igen */
  loop?: boolean;
  speed?: number;
  onEnded?: () => void;
  /** Text för skärmläsare, t.ex. ordet som tecknas */
  label: string;
  className?: string;
  /** Lägg en suddig yta över ansiktet, så att man inte kan läsa ordet på munnen (bokstavering). */
  maskMouth?: boolean;
}

/**
 * Var ansiktet brukar sitta i Teckenspråkslexikons videor, som andel av bilden.
 * Uppmätt på ett urval bokstaverade ord i båda videoformaten.
 */
const FACE_AREA = {
  narrow: { x: 0.37, y: 0.1, w: 0.25, h: 0.23 }, // 4:3
  wide: { x: 0.4, y: 0.06, w: 0.2, h: 0.3 }, // 16:9
};

type Box = { left: number; top: number; width: number; height: number };

/** Ansiktets ruta i pixlar, med hänsyn till att videon kan ha kanter (object-fit: contain). */
function faceBox(v: HTMLVideoElement): Box | null {
  const { videoWidth: vw, videoHeight: vh, clientWidth: cw, clientHeight: ch } = v;
  if (!vw || !vh || !cw || !ch) return null;
  const scale = Math.min(cw / vw, ch / vh);
  const w = vw * scale;
  const h = vh * scale;
  const area = vw / vh > 1.55 ? FACE_AREA.wide : FACE_AREA.narrow;
  return { left: (cw - w) / 2 + area.x * w, top: (ch - h) / 2 + area.y * h, width: area.w * w, height: area.h * h };
}

/**
 * Teckenvideo: startar direkt utan ljud, tryck för att spela från början.
 * Visar laddning, fel med "Försök igen" och en knapp för att spela igen när videon är slut.
 */
export function Video({ src, loop = false, speed = 1, onEnded, label, className, maskMouth = false }: VideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'loading' | 'playing' | 'ended' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  /** Rutan får videons egna proportioner när den laddats (tecken är 16:9, meningar 4:3). */
  const [aspect, setAspect] = useState<number | null>(null);
  const key = `${src}#${attempt}`;
  const [shownKey, setShownKey] = useState(key);
  if (shownKey !== key) {
    // Ny video: börja om från laddningsläget
    setShownKey(key);
    setState('loading');
  }

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.defaultMuted = true;
    v.muted = true;
    v.playbackRate = speed;
    v.defaultPlaybackRate = speed;
  }, [speed, src, attempt]);

  // Placera masken över ansiktet och flytta den när rutan ändrar storlek
  const [mask, setMask] = useState<Box | null>(null);
  const placeMask = () => {
    if (maskMouth && ref.current) setMask(faceBox(ref.current));
  };
  useEffect(() => {
    const v = ref.current;
    if (!maskMouth || !v) return;
    placeMask();
    const ro = new ResizeObserver(placeMask);
    ro.observe(v);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maskMouth, key]);

  const restart = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    v.playbackRate = speed;
    v.play().catch(() => undefined);
  };

  return (
    <div className={`video ${className ?? ''}`} data-state={state} style={aspect ? { aspectRatio: String(aspect) } : undefined}>
      <video
        key={key}
        ref={ref}
        src={src}
        autoPlay
        muted
        playsInline
        loop={loop}
        preload="auto"
        aria-label={label}
        onClick={restart}
        onPlaying={() => setState('playing')}
        onLoadedMetadata={(e) => {
          const v = e.currentTarget;
          if (v.videoWidth && v.videoHeight) setAspect(v.videoWidth / v.videoHeight);
          placeMask();
        }}
        onLoadedData={(e) => {
          e.currentTarget.playbackRate = speed;
          setState((s) => (s === 'loading' ? 'playing' : s));
        }}
        onEnded={() => {
          setState('ended');
          onEnded?.();
        }}
        onError={() => setState('error')}
      />
      {maskMouth && mask && state !== 'error' && <span className="video__mask" style={mask} aria-hidden="true" />}
      {state === 'loading' && <span className="video__spinner" aria-label="Laddar video" />}
      {state === 'ended' && !onEnded && (
        <button type="button" className="video__overlay" onClick={restart}>
          <Icon name="replay" size={28} />
          <span>Spela igen</span>
        </button>
      )}
      {state === 'error' && (
        <div className="video__overlay video__overlay--error" role="alert">
          <span>Videon kunde inte laddas. Kontrollera internetanslutningen.</span>
          <button type="button" className="btn btn--small" onClick={() => setAttempt((a) => a + 1)}>
            Försök igen
          </button>
        </div>
      )}
    </div>
  );
}

/** Ladda nästa video i förväg så att den startar direkt. */
export function PreloadVideo({ src }: { src?: string }) {
  if (!src) return null;
  return <video className="visually-hidden" src={src} preload="auto" muted playsInline aria-hidden="true" tabIndex={-1} />;
}
