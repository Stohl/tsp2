import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
  /** Pausa videon (t.ex. när man har svarat) */
  paused?: boolean;
  /** Ändras värdet startar videon om från början */
  restartToken?: number;
  /** Vad som händer när man trycker på videon eller "Spela igen". Standard: spela från början. */
  onReplay?: () => void;
  /** Videon har börjat spela (t.ex. för att ta tid) */
  onPlaying?: () => void;
}

/**
 * Var ansiktet brukar sitta i Teckenspråkslexikons videor, som andel av bilden.
 * Uppmätt på ett urval bokstaverade ord i båda videoformaten.
 */
const FACE_AREA = {
  narrow: { x: 0.37, y: 0.11, w: 0.25, h: 0.26 }, // 4:3
  wide: { x: 0.4, y: 0.06, w: 0.2, h: 0.3 }, // 16:9
};
/** Masken tonas ut mot kanten, så ytan görs lite större för att munnen ska ligga i den jämnt suddade mitten. */
const MASK_PAD = 0.12;

type Box = { left: number; top: number; width: number; height: number };

/** Ansiktets ruta i pixlar, med hänsyn till att videon kan ha kanter (object-fit: contain). */
function faceBox(v: HTMLVideoElement): Box | null {
  const { videoWidth: vw, videoHeight: vh, clientWidth: cw, clientHeight: ch } = v;
  if (!vw || !vh || !cw || !ch) return null;
  const scale = Math.min(cw / vw, ch / vh);
  const w = vw * scale;
  const h = vh * scale;
  const area = vw / vh > 1.55 ? FACE_AREA.wide : FACE_AREA.narrow;
  const padX = area.w * MASK_PAD;
  const padY = area.h * MASK_PAD;
  return {
    left: (cw - w) / 2 + (area.x - padX) * w,
    top: (ch - h) / 2 + (area.y - padY) * h,
    width: (area.w + 2 * padX) * w,
    height: (area.h + 2 * padY) * h,
  };
}

/** Oskärpans styrka i förhållande till maskens bredd, så den blir lika stark på mobil som på dator. */
const BLUR_PER_WIDTH = 0.011;

function maskStyle(box: Box): CSSProperties {
  const blur = Math.max(0.8, box.width * BLUR_PER_WIDTH);
  return { ...box, ['--mask-blur' as string]: `${blur.toFixed(2)}px` };
}

/**
 * Teckenvideo: startar direkt utan ljud, tryck för att spela från början.
 * Visar laddning, fel med "Försök igen" och en knapp för att spela igen när videon är slut.
 */
export function Video({
  src,
  loop = false,
  speed = 1,
  onEnded,
  label,
  className,
  maskMouth = false,
  paused = false,
  restartToken = 0,
  onReplay,
  onPlaying,
}: VideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'loading' | 'playing' | 'ended' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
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
  /** Tryck på videon eller "Spela igen": den som använder videon kan bestämma vad som händer. Inte när den är pausad utifrån. */
  const replay = () => {
    if (paused) return;
    if (onReplay) onReplay();
    else restart();
  };

  // Pausa utifrån, t.ex. när man har svarat, och spela vidare när pausen släpps
  const wasPaused = useRef(paused);
  useEffect(() => {
    const v = ref.current;
    if (paused) v?.pause();
    else if (wasPaused.current) v?.play().catch(() => undefined);
    wasPaused.current = paused;
  }, [paused, key]);

  // Starta om utifrån när restartToken ändras
  const lastToken = useRef(restartToken);
  useEffect(() => {
    if (restartToken === lastToken.current) return;
    lastToken.current = restartToken;
    restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [restartToken]);

  return (
    <div className={`video ${className ?? ''}`} data-state={state}>
      <video
        key={key}
        ref={ref}
        src={src}
        autoPlay={!paused}
        muted
        playsInline
        loop={loop}
        preload="auto"
        aria-label={label}
        onClick={replay}
        onPlaying={() => {
          setState('playing');
          onPlaying?.();
        }}
        onLoadedMetadata={placeMask}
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
      {maskMouth && mask && state !== 'error' && <span className="video__mask" style={maskStyle(mask)} aria-hidden="true" />}
      {state === 'loading' && <span className="video__spinner" aria-label="Laddar video" />}
      {/* Pausad utifrån: slöjan ligger kvar (annars blinkar videon till) men går inte att trycka på */}
      {state === 'ended' && !onEnded && (
        <button type="button" className="video__overlay" onClick={replay} disabled={paused}>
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
