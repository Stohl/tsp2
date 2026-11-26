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
}

/**
 * Teckenvideo: startar direkt utan ljud, tryck för att spela från början.
 * Visar laddning, fel med "Försök igen" och en knapp för att spela igen när videon är slut.
 */
export function Video({ src, loop = false, speed = 1, onEnded, label, className }: VideoProps) {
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

  const restart = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = 0;
    v.playbackRate = speed;
    v.play().catch(() => undefined);
  };

  return (
    <div className={`video ${className ?? ''}`} data-state={state}>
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
        onLoadedMetadata={(e) => rememberAspect(e.currentTarget)}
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

/**
 * Videorutan har samma proportioner som videorna. Teckenspråkslexikons videor har samma format,
 * så när den första har laddats används dess proportioner överallt (även för nedräkningen).
 */
function rememberAspect(v: HTMLVideoElement) {
  if (!v.videoWidth || !v.videoHeight) return;
  const ratio = v.videoWidth / v.videoHeight;
  if (ratio > 0.5 && ratio < 2.5) document.documentElement.style.setProperty('--video-aspect', String(Math.round(ratio * 1000) / 1000));
}

/** Ladda nästa video i förväg så att den startar direkt. */
export function PreloadVideo({ src }: { src?: string }) {
  if (!src) return null;
  return <video className="visually-hidden" src={src} preload="auto" muted playsInline aria-hidden="true" tabIndex={-1} />;
}
