import { useEffect, useRef, useState } from 'react';
import { useLibrary, useStories } from '../../data/hooks';
import { PreloadVideo, Video } from '../../components/Video';
import { Icon } from '../../components/Icon';
import { SpeedButton } from '../../components/ui';
import { CLIPS } from './clips';
import type { SignRef } from './types';

/** Paus mellan varven när en glosmening spelas om och om igen. */
const LOOP_PAUSE_MS = 1200;

/**
 * En glosmening tecken för tecken: lexikonets videor spelas efter varandra. Raden under visar glosorna med det
 * tecken som spelas markerat. Med hideGlosses visas bara prickar (i övningar, där glosorna skulle avslöja svaret).
 */
export function SignSequence({
  signs,
  loop = false,
  hideGlosses = false,
  paused = false,
}: {
  signs: SignRef[];
  loop?: boolean;
  hideGlosses?: boolean;
  /** Stoppa uppspelningen (t.ex. när man har svarat) */
  paused?: boolean;
}) {
  const lib = useLibrary();
  const words = signs.map((s) => lib.byId.get(s.id));
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const [speed, setSpeed] = useState(1);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // Pausas sekvensen medan den väntar mellan två varv stannar den i stället för att börja om
  useEffect(() => {
    if (paused && timer.current) {
      window.clearTimeout(timer.current);
      timer.current = undefined;
      setDone(true);
    }
  }, [paused]);

  const current = words[index];
  const next = words[index + 1] ?? (loop ? words[0] : undefined);

  const onEnded = () => {
    if (index < words.length - 1) {
      setIndex(index + 1);
      return;
    }
    if (loop && !paused) {
      timer.current = window.setTimeout(() => {
        timer.current = undefined;
        setIndex(0);
        setRound((r) => r + 1);
      }, LOOP_PAUSE_MS);
    } else setDone(true);
  };
  const replay = () => {
    window.clearTimeout(timer.current);
    setDone(false);
    setIndex(0);
    setRound((r) => r + 1);
  };

  return (
    <div className="gr-seq">
      <div className="gr-seq__stage">
        {current ? (
          <Video
            key={`${round}-${index}`}
            src={current.video}
            speed={speed}
            onEnded={onEnded}
            onReplay={replay}
            label={`Tecknet ${signs[index].gloss}, ${index + 1} av ${signs.length}`}
          />
        ) : (
          <div className="video video--missing">Tecknet {signs[index]?.gloss} finns inte i lexikonet.</div>
        )}
        {done && (
          <button type="button" className="video__overlay gr-seq__replay" onClick={replay}>
            <Icon name="replay" size={28} />
            <span>Spela igen</span>
          </button>
        )}
      </div>
      <PreloadVideo src={next?.video} />
      <div className="gr-seq__bar">
        <ol
          className={`gr-seq__glosses${hideGlosses ? ' is-hidden' : ''}`}
          aria-label={hideGlosses ? `${signs.length} tecken` : 'Tecknen i meningen'}
        >
          {signs.map((s, i) => (
            <li key={i} aria-current={i === index && !done ? 'true' : undefined}>
              {hideGlosses ? <span className="gr-seq__dot" aria-hidden="true" /> : s.gloss}
            </li>
          ))}
        </ol>
        <SpeedButton value={speed} onChange={setSpeed} />
      </div>
    </div>
  );
}

/**
 * Ett klipp ur STS-korpus: spelar berättelsens video från klippets start till slut och stannar där
 * (eller börjar om, med loop). Berättelsernas adresser hämtas från korpusens index, så de hålls aktuella.
 */
export function ClipVideo({ clipId, loop = false, paused = false }: { clipId: string; loop?: boolean; paused?: boolean }) {
  const clip = CLIPS[clipId];
  const stories = useStories();
  const story = stories.data?.find((s) => s.id === clip?.story);
  const src = story?.videos[0];
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<'loading' | 'playing' | 'ended' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  // Lite marginal före och efter, så att första och sista tecknet inte klipps av
  const start = Math.max(0, (clip?.start ?? 0) - 0.3);
  const end = (clip?.end ?? 0) + 0.3;

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (paused) v.pause();
    else if (state === 'playing') v.play().catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paused]);

  const playFromStart = () => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = start;
    setState('playing');
    v.play().catch(() => undefined);
  };

  if (!clip) return <div className="video video--missing">Klippet finns inte.</div>;
  if (stories.error) return <div className="video video--missing">Korpusens filmer kunde inte laddas.</div>;

  return (
    <div className="video gr-clip" data-state={state}>
      {src && (
        <video
          key={`${src}#${attempt}`}
          ref={ref}
          src={`${src}#t=${start},${end}`}
          muted
          playsInline
          autoPlay={!paused}
          preload="auto"
          aria-label={`Klipp ur STS-korpus: ${clip.meaning}`}
          onClick={playFromStart}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.currentTime < start - 0.5) e.currentTarget.currentTime = start;
          }}
          onPlaying={() => setState('playing')}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            if (v.currentTime < end) return;
            if (loop && !paused) {
              v.currentTime = start;
              v.play().catch(() => undefined);
            } else {
              v.pause();
              setState('ended');
            }
          }}
          onError={() => setState('error')}
        />
      )}
      {state === 'loading' && <span className="video__spinner" aria-label="Laddar video" />}
      {state === 'ended' && (
        <button type="button" className="video__overlay" onClick={playFromStart}>
          <Icon name="replay" size={28} />
          <span>Spela igen</span>
        </button>
      )}
      {state === 'error' && (
        <div className="video__overlay video__overlay--error" role="alert">
          <span>Klippet kunde inte laddas. Kontrollera internetanslutningen.</span>
          <button
            type="button"
            className="btn btn--small"
            onClick={() => {
              setState('loading');
              setAttempt((a) => a + 1);
            }}
          >
            Försök igen
          </button>
        </div>
      )}
    </div>
  );
}

/** Berättelsens titel för ett klipp, t.ex. "Lejonet och musen". */
export function useClipSource(clipId: string): string | undefined {
  const stories = useStories();
  const clip = CLIPS[clipId];
  return stories.data?.find((s) => s.id === clip?.story)?.title;
}
