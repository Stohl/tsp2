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
