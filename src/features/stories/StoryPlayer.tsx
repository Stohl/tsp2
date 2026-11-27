import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAsync, useStories } from '../../data/hooks';
import { loadStoryTranscript } from '../../data/load';
import type { StoryTranscript } from '../../data/types';
import { useStore, type StoryView } from '../../state/store';
import { Icon } from '../../components/Icon';
import { LoadError, Sheet, Spinner, Switch } from '../../components/ui';
import { formatDuration } from './StoriesPage';

/** Pixlar per sekund video i textflödet. */
const PX = 90;
/** Var linjen för "nu" sitter i textflödet: strax under videon. */
const HEAD_Y = 10;
const SPEEDS = [1, 0.75, 0.5];

const isTranslation = (tier: string) => tier.startsWith('Översättning');

/** Korta repliker som "Ja." och "Mmm." döljs inte i Gissa-läget och videon pausar inte efter dem. */
const isShort = (b: { start: number; end: number; text: string }) =>
  b.end - b.start < 1 || b.text.trim().split(/\s+/).length <= 2;

const hide = (text: string) => text.replace(/\S/g, '_');

/** "Glosa_DH S1" → "Glosor, dominant hand – tecknare 1" */
export function tierLabel(tier: string): string {
  const m = /^(Glosa_DH|Glosa_NonDH|Översättning)\s*S(\d+)$/.exec(tier);
  if (!m) return tier;
  const kind = m[1] === 'Glosa_DH' ? 'Glosor, dominant hand' : m[1] === 'Glosa_NonDH' ? 'Glosor, andra handen' : 'Översättning';
  return `${kind} – tecknare ${m[2]}`;
}

interface Block {
  key: string;
  start: number;
  end: number;
  text: string;
  translation: boolean;
}

/** Annoteringar för en kolumn, ihopslagna när de börjar samtidigt. */
function buildColumn(t: StoryTranscript, tiers: string[]): Block[] {
  const wanted = new Set(tiers.map((name) => t.tiers.indexOf(name)).filter((i) => i >= 0));
  const blocks: Block[] = [];
  for (const a of t.annotations) {
    if (!wanted.has(a.tier)) continue;
    const translation = isTranslation(t.tiers[a.tier]);
    const last = blocks[blocks.length - 1];
    if (last && Math.abs(last.start - a.start) < 0.01 && last.translation === translation) {
      last.text += `\n${a.text}`;
      last.end = Math.max(last.end, a.end);
    } else blocks.push({ key: `${a.tier}-${a.start}`, start: a.start, end: a.end, text: a.text, translation });
  }
  return blocks;
}

export function StoryPlayer() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const stories = useStories();
  const transcript = useAsync(() => loadStoryTranscript(id), [id]);
  const markStoryWatched = useStore((s) => s.markStoryWatched);
  const story = stories.data?.find((s) => s.id === id);

  useEffect(() => {
    if (id) markStoryWatched(id);
  }, [id, markStoryWatched]);

  const error = stories.error ?? transcript.error;
  if (error) {
    return (
      <main className="main">
        <LoadError message={error} retry={() => (stories.error ? stories.retry() : transcript.retry())} />
      </main>
    );
  }
  if (stories.data && !story) return <Navigate to="/berattelser" replace />;
  if (!transcript.data || !story) {
    return (
      <main className="main">
        <Spinner label="Laddar berättelsen" />
      </main>
    );
  }
  return <Player title={story.title} videos={story.videos} transcript={transcript.data} onExit={() => navigate('/berattelser')} />;
}

function Player({ title, videos, transcript, onExit }: { title: string; videos: string[]; transcript: StoryTranscript; onExit: () => void }) {
  const view = useStore((s) => s.storyView);
  /** Den första videon styr. Övriga kameravinklar följer med. */
  const videoRef = useRef<HTMLVideoElement>(null);
  const followers = useRef<(HTMLVideoElement | null)[]>([]);
  const [videoError, setVideoError] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  /** Gissa-läget: repliken som videon just pausade efter */
  const [guess, setGuess] = useState<Block | null>(null);
  const update = useStore((s) => s.updateStoryView);
  const [viewport, setViewport] = useState(400);

  // Nivåer som inte finns i just den här berättelsen hoppas över
  const left = useMemo(() => buildColumn(transcript, view.left), [transcript, view.left]);
  const right = useMemo(() => buildColumn(transcript, view.right), [transcript, view.right]);
  const columns = [
    { id: 'left', blocks: left, sticky: view.leftSticky },
    { id: 'right', blocks: right, sticky: view.rightSticky },
  ].filter((c) => c.blocks.length > 0);

  const total = Math.max(duration, ...transcript.annotations.map((a) => a.end), 1);
  const headY = HEAD_Y;

  // Följ videon i textflödet, och pausa vid dolda översättningar i testläget
  const userScrolling = useRef(false);
  const lastProgrammatic = useRef(0);
  const prevTime = useRef(0);
  const hidden = useRef<Block[]>([]);
  hidden.current = view.hideTranslations ? [...left, ...right].filter((b) => b.translation && !isShort(b) && !revealed.has(b.key)) : [];
  /** "Se igen": spela repliken en gång till och stanna vid dess slut */
  const replay = useRef<Block | null>(null);
  const isHiddenBlock = (b: Block) => view.hideTranslations && b.translation && !isShort(b) && !revealed.has(b.key);

  useEffect(() => {
    let frame = 0;
    const loop = () => {
      const v = videoRef.current;
      const el = scrollRef.current;
      if (v && el) {
        const t = v.currentTime;
        if (!v.paused && !userScrolling.current) {
          const again = replay.current;
          const passed = again && again.end > prevTime.current && again.end <= t ? again : hidden.current.find((b) => b.end > prevTime.current && b.end <= t);
          if (passed) {
            v.pause();
            replay.current = null;
            setGuess(passed);
          }
        }
        for (const f of followers.current) {
          if (!f) continue;
          if (Math.abs(f.currentTime - t) > 0.25) f.currentTime = t;
          if (f.playbackRate !== v.playbackRate) f.playbackRate = v.playbackRate;
          if (v.paused !== f.paused) (v.paused ? f.pause() : f.play().catch(() => undefined));
        }
        prevTime.current = t;
        if (!userScrolling.current) {
          const target = t * PX;
          if (Math.abs(el.scrollTop - target) > 0.5) {
            el.scrollTop = target;
            lastProgrammatic.current = el.scrollTop;
          }
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const measure = () => setViewport(el.clientHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Scrolla i texten för att spola i videon
  const resumeTimer = useRef<ReturnType<typeof setTimeout>>();
  const wasPlaying = useRef(false);
  const onScroll = () => {
    const el = scrollRef.current;
    const v = videoRef.current;
    if (!el || !v) return;
    if (Math.abs(el.scrollTop - lastProgrammatic.current) < 4) return;
    if (!userScrolling.current) {
      userScrolling.current = true;
      replay.current = null;
      setGuess(null);
      wasPlaying.current = !v.paused;
      v.pause();
    }
    v.currentTime = Math.min(total, el.scrollTop / PX);
    clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => {
      userScrolling.current = false;
      lastProgrammatic.current = el.scrollTop;
      if (wasPlaying.current) v.play().catch(() => undefined);
    }, 500);
  };

  const toggle = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => undefined);
    else v.pause();
  };

  const seek = (t: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = t;
    v.play().catch(() => undefined);
  };

  const seeAgain = (b: Block) => {
    const v = videoRef.current;
    if (!v) return;
    replay.current = b;
    setGuess(null);
    v.currentTime = Math.max(0, b.start - 0.3);
    v.play().catch(() => undefined);
  };
  const reveal = (b: Block) => setRevealed((r) => new Set(r).add(b.key));
  const resume = () => {
    setGuess(null);
    videoRef.current?.play().catch(() => undefined);
  };

  const cycleSpeed = () => {
    const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length];
    setSpeed(next);
    if (videoRef.current) videoRef.current.playbackRate = next;
  };

  return (
    <main className="player">
      <header className="player__top">
        <button type="button" className="icon-btn" aria-label="Tillbaka till berättelserna" onClick={onExit}>
          <Icon name="back" />
        </button>
        <h1 className="player__title">{title}</h1>
        <button type="button" className="icon-btn" aria-label="Inställningar för texten" onClick={() => setSettingsOpen(true)}>
          <Icon name="settings" />
        </button>
      </header>

      <div className="player__controls">
        <button type="button" className="icon-btn player__play" aria-label={playing ? 'Pausa' : 'Spela'} onClick={toggle}>
          <Icon name={playing ? 'pause' : 'play'} />
        </button>
        <span className="player__time">
          {formatDuration(time)} / {formatDuration(total)}
        </span>
        <button
          type="button"
          className={`guess-toggle${view.hideTranslations ? ' is-on' : ''}`}
          aria-pressed={view.hideTranslations}
          onClick={() => {
            setGuess(null);
            update({ hideTranslations: !view.hideTranslations });
          }}
        >
          <Icon name={view.hideTranslations ? 'eyeOff' : 'eye'} size={18} />
          Gissa
        </button>
        <button type="button" className="btn btn--small btn--quiet" onClick={cycleSpeed} aria-label={`Hastighet ${speed}×, byt`}>
          {String(speed).replace('.', ',')}×
        </button>
      </div>

      <div className={`player__video${videos.length > 1 ? ' player__video--pair' : ''}`}>
        {videos.map((src, i) =>
          i === 0 ? (
            <video
              key={src}
              ref={videoRef}
              src={src}
              playsInline
              preload="auto"
              onClick={toggle}
              onPlay={() => {
                setPlaying(true);
                setGuess(null);
              }}
              onPause={() => setPlaying(false)}
              onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
              onError={() => setVideoError(true)}
            />
          ) : (
            <video
              key={src}
              ref={(el) => {
                followers.current[i - 1] = el;
              }}
              src={src}
              playsInline
              muted
              preload="auto"
              onClick={toggle}
            />
          ),
        )}
        {videoError && (
          <p className="player__error" role="alert">
            Videon kunde inte laddas. Korpusens webbplats kan ha bytt adress till filmen.
          </p>
        )}
      </div>

      {guess && !playing && (
        <div className="guess" role="region" aria-label="Gissa vad som tecknades">
          {revealed.has(guess.key) ? (
            <button type="button" className="guess__text" onClick={resume}>
              {guess.text}
            </button>
          ) : (
            <button type="button" className="guess__text is-hidden" onClick={() => reveal(guess)} aria-label="Visa texten">
              {hide(guess.text)}
            </button>
          )}
          <div className="guess__actions">
            <button type="button" className="btn btn--small btn--quiet" onClick={() => seeAgain(guess)}>
              <Icon name="replay" size={18} /> Se igen
            </button>
            {revealed.has(guess.key) ? (
              <button type="button" className="btn btn--small" onClick={resume}>
                <Icon name="play" size={16} /> Fortsätt
              </button>
            ) : (
              <button type="button" className="btn btn--small" onClick={() => reveal(guess)}>
                <Icon name="eye" size={18} /> Visa texten
              </button>
            )}
          </div>
        </div>
      )}

      <div className="transcript" ref={scrollRef} onScroll={onScroll} style={{ ['--head' as string]: `${headY}px` }}>
        <div className="transcript__head" aria-hidden="true" />
        {time < 0.5 && columns.length > 0 && (
          <p className="transcript__intro" style={{ top: headY + 8 }}>
            Starta videon så rullar texten fram här. Scrolla för att spola.
          </p>
        )}
        {columns.length === 0 ? (
          <p className="transcript__empty">Inga nivåer valda. Välj vad som ska visas under inställningar.</p>
        ) : (
          <div
            className="transcript__cols"
            style={{ height: total * PX + viewport, gridTemplateColumns: `repeat(${columns.length}, minmax(0, 1fr))` }}
          >
            {columns.map((col) => (
              <div key={col.id} className="transcript__col">
                {col.blocks.map((b) => {
                  const active = time >= b.start && time <= b.end;
                  const isHidden = isHiddenBlock(b);
                  return (
                    <div
                      key={b.key}
                      className={`annotation${active ? ' is-active' : ''}${b.translation ? ' is-translation' : ''}`}
                      style={{ top: headY + b.start * PX, height: col.sticky ? Math.max((b.end - b.start) * PX, 24) : undefined }}
                    >
                      <button
                        type="button"
                        className={`annotation__text${col.sticky ? ' is-sticky' : ''}`}
                        onClick={() => (isHidden ? reveal(b) : seek(b.start))}
                        aria-label={isHidden ? 'Visa översättningen' : undefined}
                      >
                        {isHidden ? hide(b.text) : b.text.replace(/\+/g, '+\n')}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        )}
      </div>

      <StorySettings open={settingsOpen} onClose={() => setSettingsOpen(false)} tiers={transcript.tiers} />
    </main>
  );
}

function StorySettings({ open, onClose, tiers }: { open: boolean; onClose: () => void; tiers: string[] }) {
  const view = useStore((s) => s.storyView);
  const update = useStore((s) => s.updateStoryView);
  const toggleTier = (side: 'left' | 'right', tier: string, on: boolean) => {
    const current = view[side];
    update({ [side]: on ? [...current, tier] : current.filter((t) => t !== tier) } as Partial<StoryView>);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Vad ska visas?">
      {(['left', 'right'] as const).map((side) => (
        <section key={side} className="story-settings__group">
          <h3 className="word-card__heading">{side === 'left' ? 'Vänster kolumn' : 'Höger kolumn'}</h3>
          <div className="settings">
            {tiers.map((tier) => (
              <Switch key={tier} label={tierLabel(tier)} checked={view[side].includes(tier)} onChange={(on) => toggleTier(side, tier, on)} />
            ))}
            <Switch
              label="Låt texten hänga kvar"
              description="Texten står still vid linjen så länge den tecknas."
              checked={side === 'left' ? view.leftSticky : view.rightSticky}
              onChange={(on) => update(side === 'left' ? { leftSticky: on } : { rightSticky: on })}
            />
          </div>
        </section>
      ))}
      <section className="story-settings__group">
        <h3 className="word-card__heading">Testa dig själv</h3>
        <div className="settings">
          <Switch
            label="Gissa vad som tecknas"
            description="Översättningen döljs och videon pausar efter varje replik. Se igen, visa texten och fortsätt. Korta repliker som ”Ja” visas direkt."
            checked={view.hideTranslations}
            onChange={(on) => update({ hideTranslations: on })}
          />
        </div>
      </section>
    </Sheet>
  );
}
