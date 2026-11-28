import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAsync, useLibrary, useStories } from '../../data/hooks';
import { loadStoryTranscript } from '../../data/load';
import type { Story, Word } from '../../data/types';
import { useStore } from '../../state/store';
import { buildBlocks, buildRound, currentSign, judgeGaps, spelledOut, type SignBlock, type SignRound } from '../../lib/signrow';
import { EmptyState, LoadError, SpeedButton, Spinner } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { SessionTop } from '../practice/PracticePage';
import { SessionResults, type ResultItem } from '../practice/SessionResults';
import { useTapGuard } from '../../components/useTapGuard';

/** Bokstavering går fort, så den spelas om i halv hastighet. */
const SPELL_RATE = 0.5;
/** Hur långt före ett tecken "se igen" börjar spela. */
const LEAD_IN = 1;
/** Tid efter Kontrollera då tryck ignoreras, så att ett dubbeltryck inte hoppar över facit. */
const CHECK_GUARD_MS = 600;

export function SignRowPage() {
  const { id } = useParams();
  const stories = useStories();
  const navigate = useNavigate();
  const story = stories.data?.find((s) => s.id === id);
  const transcript = useAsync(() => (id ? loadStoryTranscript(id) : Promise.reject(new Error('Ingen berättelse'))), [id]);
  const exit = () => navigate('/tecken');

  if (stories.data && !story) return <Navigate to="/tecken" replace />;
  if (stories.error || transcript.error) {
    return (
      <main className="main">
        <SessionTop title="Tecken för tecken" onExit={exit} />
        <LoadError message={stories.error ?? transcript.error ?? ''} retry={stories.error ? stories.retry : transcript.retry} />
      </main>
    );
  }
  if (!story || !transcript.data) {
    return (
      <main className="main">
        <SessionTop title="Tecken för tecken" onExit={exit} />
        <Spinner label="Laddar berättelsen" />
      </main>
    );
  }
  return <Session key={story.id} story={story} transcript={transcript.data} onExit={exit} />;
}

// ------------------------------------------------------------------ Video

/**
 * Spelar delar av berättelsen: från en tidpunkt till en annan, och stannar där. En eller två kameravinklar;
 * den första styr och de andra följer med.
 */
function useSegmentPlayer(speed: number) {
  const leader = useRef<HTMLVideoElement | null>(null);
  const followers = useRef<(HTMLVideoElement | null)[]>([]);
  const stopAt = useRef<number | null>(null);
  const baseRate = useRef(speed);
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState(false);
  baseRate.current = speed;

  useEffect(() => {
    let frame = 0;
    let lastSet = 0;
    const loop = (now: number) => {
      const v = leader.current;
      if (v) {
        const t = v.currentTime;
        if (!v.paused && stopAt.current !== null && t >= stopAt.current) {
          v.pause();
          stopAt.current = null;
          v.playbackRate = baseRate.current;
        }
        for (const f of followers.current) {
          if (!f) continue;
          if (Math.abs(f.currentTime - t) > 0.15) f.currentTime = t;
          if (f.playbackRate !== v.playbackRate) f.playbackRate = v.playbackRate;
          if (v.paused !== f.paused) (v.paused ? f.pause() : f.play().catch(() => undefined));
        }
        if (now - lastSet > 80) {
          lastSet = now;
          setTime(t);
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, []);

  const playRange = useCallback((from: number, to: number, rate?: number) => {
    const v = leader.current;
    if (!v) return;
    const go = () => {
      v.currentTime = Math.max(0, from);
      v.playbackRate = rate ?? baseRate.current;
      stopAt.current = to;
      for (const f of followers.current) if (f) f.currentTime = v.currentTime;
      v.play().catch(() => undefined);
    };
    if (v.readyState >= 1) go();
    else v.addEventListener('loadedmetadata', go, { once: true });
  }, []);

  const stop = useCallback(() => {
    stopAt.current = null;
    leader.current?.pause();
  }, []);

  return { leader, followers, time, playing, setPlaying, error, setError, playRange, stop };
}

type Player = ReturnType<typeof useSegmentPlayer>;

function Videos({ videos, player }: { videos: string[]; player: Player }) {
  return (
    <div className={`player__video signrow__video${videos.length > 1 ? ' player__video--pair' : ''}`}>
      {videos.map((src, i) => (
        <video
          key={src}
          ref={(el) => {
            if (i === 0) player.leader.current = el;
            else player.followers.current[i - 1] = el;
          }}
          src={src}
          playsInline
          muted
          preload="auto"
          onPlay={i === 0 ? () => player.setPlaying(true) : undefined}
          onPause={i === 0 ? () => player.setPlaying(false) : undefined}
          onError={i === 0 ? () => player.setError(true) : undefined}
        />
      ))}
      {player.error && <p className="player__error">Videon kunde inte laddas. Kontrollera internetanslutningen.</p>}
    </div>
  );
}

// ------------------------------------------------------------------ Omgången

interface Answer {
  text: string;
  wordId?: string;
  correct: boolean;
}

function Session({ story, transcript, onExit }: { story: Story; transcript: Parameters<typeof buildBlocks>[0]; onExit: () => void }) {
  const lib = useLibrary();
  const speed = useStore((s) => s.settings.signRowSpeed);
  const updateSettings = useStore((s) => s.updateSettings);
  const markStoryWatched = useStore((s) => s.markStoryWatched);
  const player = useSegmentPlayer(speed);
  const blocks = useMemo(
    () => buildBlocks(transcript, story, (t) => lib.variantsByText.get(t), (id) => lib.byId.has(id)),
    [transcript, story, lib],
  );
  // Ord man har i Lär mig eller Kan blir luckor i första hand
  const [familiar] = useState(() => {
    const words = useStore.getState().words;
    return new Set(Object.keys(words).filter((id) => (words[id]?.level ?? 0) > 0));
  });
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [finished, setFinished] = useState(false);
  const rounds = useRef(new Map<number, SignRound>());
  const roundFor = (i: number) => {
    let r = rounds.current.get(i);
    if (!r) rounds.current.set(i, (r = buildRound(blocks, i, familiar)));
    return r;
  };

  const finish = () => {
    player.stop();
    setFinished(true);
  };
  const exit = () => (answers.length > 0 && !finished ? finish() : onExit());

  if (blocks.length === 0) {
    return (
      <main className="main">
        <SessionTop title={story.title} onExit={onExit} />
        <EmptyState title="Den här berättelsen går inte att öva på">
          <p>Den saknar översättning eller glosor. Välj en annan berättelse.</p>
        </EmptyState>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="main">
        <SessionResults
          title={`Tecken för tecken: ${story.title}`}
          items={summarize(answers, lib.byId)}
          onAgain={() => {
            rounds.current.clear();
            setAnswers([]);
            setIndex(0);
            setFinished(false);
          }}
          onDone={onExit}
        />
      </main>
    );
  }

  const block = blocks[index];
  // Svaren sparas redan vid Kontrollera, så att de kommer med om man avslutar mitt i
  const answered = (blockAnswers: Answer[]) => setAnswers((a) => [...a, ...blockAnswers]);
  const next = () => {
    if (index + 1 >= blocks.length) {
      markStoryWatched(story.id);
      if (answers.length > 0) finish();
      else onExit();
    } else {
      setIndex(index + 1);
    }
  };

  return (
    <main className="main session signrow">
      <SessionTop title={story.title} onExit={exit}>
        <span className="session-top__title signrow__count">
          Block {index + 1} av {blocks.length}
        </span>
        <SpeedButton value={speed} onChange={(v) => updateSettings({ signRowSpeed: v })} />
      </SessionTop>
      <Videos videos={story.videos} player={player} />
      <BlockStep
        key={index}
        block={block}
        round={roundFor(index)}
        player={player}
        last={index + 1 >= blocks.length}
        onChecked={answered}
        onNext={next}
      />
    </main>
  );
}

/** Ett resultat per ord; har samma ord frågats flera gånger räknas det som rätt bara om alla svar var rätt. */
function summarize(answers: Answer[], byId: Map<string, Word>): ResultItem[] {
  const merged = new Map<string, Answer>();
  for (const a of answers) {
    const key = a.wordId ?? a.text;
    const prev = merged.get(key);
    merged.set(key, { ...a, correct: (prev?.correct ?? true) && a.correct });
  }
  return [...merged.values()].map((a) => {
    const word = a.wordId ? byId.get(a.wordId) : undefined;
    return word ? { word, correct: a.correct } : { text: a.text, correct: a.correct };
  });
}

// ------------------------------------------------------------------ Ett block

function BlockStep({
  block,
  round,
  player,
  last,
  onChecked,
  onNext,
}: {
  block: SignBlock;
  round: SignRound;
  player: Player;
  last: boolean;
  onChecked: (answers: Answer[]) => void;
  onNext: () => void;
}) {
  const ready = useTapGuard();
  const [filled, setFilled] = useState<(number | null)[]>(() => round.gaps.map(() => null));
  const [shownSpelling, setShownSpelling] = useState<Set<number>>(new Set());
  const [checked, setChecked] = useState(false);
  const checkedAt = useRef(0);

  const gapAt = useMemo(() => new Map(round.gaps.map((g, i) => [g.sign, i])), [round]);
  const used = new Set(filled.filter((x): x is number => x !== null));
  const nextSlot = filled.indexOf(null);
  const complete = nextSlot === -1;
  const chosen = filled.map((chip) => (chip === null ? null : round.chips[chip]));
  const judged = judgeGaps(round.gaps, chosen);
  const right = judged.map((j) => j === 'right');
  const rightCount = right.filter(Boolean).length;
  // Förklaringar: förväxlingar för sig (en rad per par), övriga fel en rad var
  const notes: string[] = [];
  judged.forEach((j, i) => {
    const answer = round.gaps[i].answer;
    const picked = chosen[i] ?? '';
    if (j === 'swapped') {
      const k = judged.findIndex((x, n) => n > i && x === 'swapped' && chosen[n] === answer);
      if (k > i) notes.push(`Du blandade ihop ${answer} och ${picked}. Tryck på dem för att se skillnaden.`);
    } else if (j === 'misplaced') {
      notes.push(`${picked} finns i blocket men på en annan plats. Här är det ${answer}.`);
    } else if (j === 'wrong') {
      notes.push(`Du valde ${picked}, rätt är ${answer}.`);
    }
  });
  const active = player.playing ? currentSign(block, player.time) : -1;

  // playRange är stabil; spelaren som helhet byts ut vid varje uppdatering av tiden
  const { playRange } = player;
  const playBlock = useCallback(() => playRange(block.start - 0.3, block.end + 0.2), [playRange, block]);
  // Blocket spelas automatiskt en gång när det visas
  useEffect(() => {
    playBlock();
  }, [playBlock]);

  const replaySign = (i: number) => {
    const s = block.signs[i];
    const slow = s.kind === 'spell';
    player.playRange(Math.max(block.start - 0.3, s.start - LEAD_IN), s.end + 0.15, slow ? SPELL_RATE : undefined);
  };

  const place = (chip: number) => {
    if (checked || !ready()) return;
    if (used.has(chip)) {
      setFilled((f) => f.map((x) => (x === chip ? null : x)));
      return;
    }
    if (complete) return;
    setFilled((f) => f.map((x, i) => (i === nextSlot ? chip : x)));
  };
  const clear = (slot: number) => !checked && setFilled((f) => f.map((x, i) => (i === slot ? null : x)));
  const check = () => {
    if (checked || !complete || !ready()) return;
    checkedAt.current = performance.now();
    setChecked(true);
    onChecked(round.gaps.map((g, i) => ({ text: g.answer, wordId: block.signs[g.sign].wordId, correct: right[i] })));
  };
  const next = () => {
    if (!checked || performance.now() - checkedAt.current < CHECK_GUARD_MS) return;
    player.stop();
    onNext();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const n = Number(e.key);
      if (!checked && n >= 1 && n <= round.chips.length) place(n - 1);
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (checked) next();
        else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const gapsLeft = round.gaps.length;
  return (
    <div className="step signrow__step">
      {checked && gapsLeft > 0 && (
        <p className={`cloze__verdict ${rightCount === gapsLeft ? 'is-right' : 'is-wrong'}`} role="status">
          {rightCount === gapsLeft ? 'Alla rätt!' : `${rightCount} av ${gapsLeft} rätt`}
        </p>
      )}

      <p className="signrow__hint">
        {block.signs.length} tecken{gapsLeft > 0 ? `, ${gapsLeft} ${gapsLeft === 1 ? 'lucka' : 'luckor'}` : ''}. Tryck på ett tecken för att se det
        igen.
      </p>

      <ol className="signrow__row">
        {block.signs.map((s, i) => {
          const isActive = i === active;
          const slot = gapAt.get(i);
          if (slot !== undefined) {
            if (checked) {
              return (
                <li key={i}>
                  <button
                    type="button"
                    className={`sr-sign sr-answer ${
                      judged[slot] === 'right' ? 'is-right' : judged[slot] === 'wrong' ? 'is-wrong' : 'is-mixed'
                    }${isActive ? ' is-active' : ''}`}
                    onClick={() => replaySign(i)}
                  >
                    {s.text}
                    {s.gloss && <span className="sr-gloss">{s.gloss}</span>}
                  </button>
                </li>
              );
            }
            const chip = filled[slot];
            return (
              <li key={i} className="sr-gap-wrap">
                <button
                  type="button"
                  className={`sr-sign sr-gap${chip !== null ? ' is-filled' : ''}${slot === nextSlot ? ' is-next' : ''}${isActive ? ' is-active' : ''}`}
                  onClick={() => replaySign(i)}
                  aria-label={chip !== null ? `Lucka ${slot + 1}: ${round.chips[chip]}. Tryck för att se tecknet igen.` : `Lucka ${slot + 1}. Tryck för att se tecknet igen.`}
                >
                  {chip !== null ? round.chips[chip] : ''}
                </button>
                {chip !== null && (
                  <button type="button" className="sr-remove" aria-label={`Ta bort ${round.chips[chip]}`} onClick={() => clear(slot)}>
                    <Icon name="close" size={12} />
                  </button>
                )}
              </li>
            );
          }
          if (s.kind === 'spell') {
            const shown = checked || shownSpelling.has(i);
            return (
              <li key={i} className="sr-gap-wrap">
                <button
                  type="button"
                  className={`sr-sign sr-spell${isActive ? ' is-active' : ''}`}
                  onClick={() => replaySign(i)}
                  aria-label={shown ? `Bokstaverar ${spelledOut(s.text)}. Tryck för att se igen.` : `Bokstavering med ${s.text.length} bokstäver. Tryck för att se igen.`}
                >
                  <span className="sr-spell__label">bokstaverar</span>
                  {shown ? (
                    spelledOut(s.text)
                  ) : (
                    <span className="sr-boxes" aria-hidden="true">
                      {[...s.text].map((_, j) => (
                        <span key={j} className="sr-box" />
                      ))}
                    </span>
                  )}
                </button>
                {!shown && (
                  <button
                    type="button"
                    className="sr-remove sr-reveal"
                    aria-label="Visa bokstäverna"
                    onClick={() => setShownSpelling((x) => new Set(x).add(i))}
                  >
                    <Icon name="eye" size={14} />
                  </button>
                )}
              </li>
            );
          }
          return (
            <li key={i}>
              <button
                type="button"
                className={`sr-sign${s.kind === 'word' ? '' : ' sr-meta'}${isActive ? ' is-active' : ''}`}
                onClick={() => replaySign(i)}
              >
                {s.text}
                {s.gloss && <span className="sr-gloss">{s.gloss}</span>}
              </button>
            </li>
          );
        })}
      </ol>

      {checked ? (
        <>
          {notes.length > 0 && (
            <ul className="cloze__mistakes">
              {notes.map((n) => (
                <li key={n}>{n}</li>
              ))}
            </ul>
          )}
          <p className="signrow__translation">{block.translation}</p>
          <div className="cloze__actions">
            <button type="button" className="btn btn--quiet" onClick={playBlock}>
              <Icon name="replay" size={18} /> Se igen
            </button>
            <button type="button" className="btn" onClick={next}>
              {last ? 'Visa resultat' : 'Nästa block'}
            </button>
          </div>
        </>
      ) : (
        <>
          {gapsLeft === 0 && <p className="signrow__guess">Inga luckor här. Gissa vad blocket betyder och jämför sedan.</p>}
          <div className="cloze__chips">
            {round.chips.map((chip, i) => (
              <button
                key={i}
                type="button"
                className={`cloze__chip sr-chip${used.has(i) ? ' is-used' : ''}`}
                onClick={() => place(i)}
                aria-pressed={used.has(i)}
                aria-label={used.has(i) ? `${chip}, placerad. Tryck för att ta tillbaka.` : undefined}
              >
                {chip}
              </button>
            ))}
          </div>
          <div className="cloze__actions">
            <button type="button" className="btn btn--quiet" onClick={playBlock}>
              <Icon name="replay" size={18} /> Se igen
            </button>
            <button type="button" className="btn" onClick={check} disabled={!complete}>
              {gapsLeft > 0 ? 'Kontrollera' : 'Visa översättningen'}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
