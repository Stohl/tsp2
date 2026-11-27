import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLibrary, usePhrases } from '../../data/hooks';
import type { Phrase } from '../../data/types';
import { useStore } from '../../state/store';
import { SENTENCE_LEVELS, availablePhrases, buildSentenceSession, levelLabel } from '../../lib/sentences';
import {
  HINT_STEPS,
  buildCloze,
  buildFormPool,
  matchTaggedWords,
  revealedCount,
  sameWord,
  tokenize,
  type Cloze,
  type ClozeToken,
  type WordLookup,
} from '../../lib/cloze';
import { EmptyState, LoadError, Segments, Spinner } from '../../components/ui';
import { PreloadVideo, Video } from '../../components/Video';
import { SessionTop } from '../practice/PracticePage';
import { SessionResults } from '../practice/SessionResults';
import { useLearnedIds } from './SentencesPage';
import { useTapGuard } from '../../components/useTapGuard';
import { useWordSheet } from '../word/WordSheet';
import { Icon } from '../../components/Icon';

export const SENTENCE_SPEEDS = [1, 0.75, 0.5];
const speedLabel = (s: number) => `${String(s).replace('.', ',')}×`;

export function SentenceSession() {
  const { level: param } = useParams();
  const level = Number(param);
  const phrases = usePhrases();
  const learned = useLearnedIds();
  const navigate = useNavigate();
  const [round, setRound] = useState(0);

  if (!SENTENCE_LEVELS.includes(level as (typeof SENTENCE_LEVELS)[number])) return <Navigate to="/meningar" replace />;
  const title = `Meningar, ${levelLabel(level).toLowerCase()}`;

  if (phrases.error || !phrases.data) {
    return (
      <main className="main">
        <SessionTop title={title} onExit={() => navigate('/meningar')} />
        {phrases.error ? <LoadError message={phrases.error} retry={phrases.retry} /> : <Spinner label="Laddar meningar" />}
      </main>
    );
  }

  const available = availablePhrases(phrases.data, learned).filter((p) => p.level === level);
  return (
    <Round
      key={round}
      title={title}
      all={phrases.data}
      available={available}
      known={learned}
      onAgain={() => setRound((r) => r + 1)}
    />
  );
}

function Round({
  title,
  all,
  available,
  known,
  onAgain,
}: {
  title: string;
  all: Phrase[];
  available: Phrase[];
  known: Set<string>;
  onAgain: () => void;
}) {
  const navigate = useNavigate();
  const lib = useLibrary();
  const setSentenceResult = useStore((s) => s.setSentenceResult);
  const clozeOn = useStore((s) => s.settings.sentenceCloze);
  const speed = useStore((s) => s.settings.sentenceSpeed);
  const [items] = useState(() => buildSentenceSession(available, useStore.getState().sentences));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => items.map(() => null));
  const lookup: WordLookup = (id) => lib.byId.get(id);
  // Luckorna byggs en gång per omgång, så att de inte ändras om man öppnar ett ordkort och går tillbaka
  const [clozes] = useState(() => {
    if (!clozeOn) return items.map(() => null);
    const pool = buildFormPool(all, lookup);
    return items.map((p) => buildCloze(p, lookup, pool, known));
  });
  const exit = () => navigate('/meningar');

  if (items.length === 0) {
    return (
      <main className="main">
        <SessionTop title={title} onExit={exit} />
        <EmptyState title="Inga meningar på den här nivån än">
          <p>Lär dig fler ord så blir fler meningar tillgängliga.</p>
        </EmptyState>
      </main>
    );
  }

  if (index >= items.length) {
    return (
      <main className="main">
        <SessionResults
          title={title}
          items={items.map((p, i) => ({ text: p.text, correct: !!results[i] }))}
          onAgain={onAgain}
          onDone={exit}
        />
      </main>
    );
  }

  const answer = (understood: boolean) => {
    setSentenceResult(items[index].id, understood);
    setResults((r) => r.map((x, i) => (i === index ? understood : x)));
    setIndex((i) => i + 1);
  };

  const phrase = items[index];
  const cloze = clozes[index];
  return (
    <main className="main session">
      <SessionTop title={title} onExit={exit}>
        <Segments results={results} current={index} />
        <SpeedToggle />
      </SessionTop>
      {cloze ? (
        <ClozeStep key={phrase.id} phrase={phrase} cloze={cloze} speed={speed} onAnswer={answer} />
      ) : (
        <RevealStep key={phrase.id} phrase={phrase} speed={speed} onAnswer={answer} />
      )}
      <PreloadVideo src={items[index + 1]?.video} />
    </main>
  );
}

/** Knapp som växlar videons hastighet: 1× → 0,75× → 0,5×. */
function SpeedToggle() {
  const speed = useStore((s) => s.settings.sentenceSpeed);
  const update = useStore((s) => s.updateSettings);
  const next = SENTENCE_SPEEDS[(SENTENCE_SPEEDS.indexOf(speed) + 1) % SENTENCE_SPEEDS.length] ?? 1;
  return (
    <button
      type="button"
      className="speed-toggle"
      aria-label={`Hastighet ${speedLabel(speed)}. Byt till ${speedLabel(next)}`}
      onClick={() => update({ sentenceSpeed: next })}
    >
      {speedLabel(speed)}
    </button>
  );
}

function SentenceVideo({ phrase, speed }: { phrase: Phrase; speed: number }) {
  return phrase.video ? (
    <Video src={phrase.video} speed={speed} label="Meningen tecknas" />
  ) : (
    <div className="video video--missing">Ingen video finns för den här meningen.</div>
  );
}

/** Ungefärlig bredd för ett dolt ord, i em, så att man ser meningens form men inte orden. */
const hiddenWidth = (text: string) => Math.max(1.1, Math.min(7, 0.3 + text.length * 0.52));

/** Tid efter Kontrollera då tryck ignoreras, så att ett dubbeltryck inte hoppar över facit. */
const CHECK_GUARD_MS = 600;

function ClozeStep({
  phrase,
  cloze,
  speed,
  onAnswer,
}: {
  phrase: Phrase;
  cloze: Cloze;
  speed: number;
  onAnswer: (understood: boolean) => void;
}) {
  const ready = useTapGuard();
  const openWord = useWordSheet();
  const [filled, setFilled] = useState<(number | null)[]>(() => cloze.blanks.map(() => null));
  const [hints, setHints] = useState(0);
  const [checked, setChecked] = useState(false);
  const checkedAt = useRef(0);

  const blankAt = useMemo(() => new Map(cloze.blanks.map((b, i) => [b.token, i])), [cloze]);
  const shown = useMemo(
    () => new Set(cloze.hintOrder.slice(0, revealedCount(cloze.hintOrder.length, hints))),
    [cloze, hints],
  );
  const used = new Set(filled.filter((x): x is number => x !== null));
  const nextSlot = filled.indexOf(null);
  const complete = nextSlot === -1;
  const right = filled.map((chip, i) => chip !== null && sameWord(cloze.chips[chip], cloze.blanks[i].answer));
  const rightCount = right.filter(Boolean).length;
  const canHint = !checked && hints < HINT_STEPS && cloze.hintOrder.length > 0;

  const place = (chip: number) => {
    if (checked || !ready()) return;
    // En använd bricka tas tillbaka från sin lucka
    if (used.has(chip)) {
      setFilled((f) => f.map((x) => (x === chip ? null : x)));
      return;
    }
    if (complete) return;
    setFilled((f) => f.map((x, i) => (i === nextSlot ? chip : x)));
  };
  const clear = (slot: number) => {
    if (checked) return;
    setFilled((f) => f.map((x, i) => (i === slot ? null : x)));
  };
  const check = () => {
    if (checked || !complete || !ready()) return;
    checkedAt.current = performance.now();
    setChecked(true);
  };
  const next = () => {
    if (!checked || performance.now() - checkedAt.current < CHECK_GUARD_MS) return;
    onAnswer(rightCount === cloze.blanks.length);
  };

  // Tangentbord: 1–9 väljer bricka, Backsteg tar bort senaste, Enter kontrollerar och går vidare
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open]')) return;
      const n = Number(e.key);
      if (!checked && n >= 1 && n <= cloze.chips.length) place(n - 1);
      else if (!checked && e.key === 'Backspace') {
        for (let i = filled.length - 1; i >= 0; i--) {
          if (filled[i] !== null) {
            clear(i);
            break;
          }
        }
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (checked) next();
        else check();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="step">
      <SentenceVideo phrase={phrase} speed={speed} />

      {checked ? (
        <p className={`cloze__verdict ${rightCount === cloze.blanks.length ? 'is-right' : 'is-wrong'}`} role="status">
          {rightCount === cloze.blanks.length ? 'Alla rätt!' : `${rightCount} av ${cloze.blanks.length} rätt`}
        </p>
      ) : (
        <p className="cloze__prompt">
          {used.size > 0 ? 'Fel ord? Tryck på det för att ta bort det.' : 'Välj orden som saknas'}
        </p>
      )}

      <p className={`cloze__sentence${checked ? ' is-checked' : ''}`}>
        {cloze.tokens.map((t, i) => {
          const slot = blankAt.get(i);
          if (slot !== undefined) {
            if (checked) {
              return (
                <button
                  key={i}
                  type="button"
                  className={`cloze__sign cloze__answer ${right[slot] ? 'is-right' : 'is-wrong'}`}
                  onClick={() => openWord(cloze.blanks[slot].wordId)}
                >
                  {t.text}
                </button>
              );
            }
            const chip = filled[slot];
            return (
              <button
                key={i}
                type="button"
                className={`cloze__gap${chip !== null ? ' is-filled' : ''}${slot === nextSlot ? ' is-next' : ''}`}
                onClick={() => clear(slot)}
                aria-label={chip !== null ? `Lucka ${slot + 1}: ${cloze.chips[chip]}. Tryck för att ta bort.` : `Lucka ${slot + 1}, tom`}
              >
                {chip !== null && (
                  <>
                    {cloze.chips[chip]}
                    <Icon name="close" size={14} className="cloze__remove" />
                  </>
                )}
              </button>
            );
          }
          if (!t.word) return <Fragment key={i}>{t.text}</Fragment>;
          if (checked) return <SignWord key={i} token={t} onOpen={openWord} />;
          if (shown.has(i)) return <Fragment key={i}>{t.text}</Fragment>;
          return <span key={i} className="cloze__hidden" style={{ width: `${hiddenWidth(t.text)}em` }} role="img" aria-label="dolt ord" />;
        })}
      </p>

      {checked ? (
        <>
          {cloze.blanks.some((_, i) => !right[i]) && (
            <ul className="cloze__mistakes">
              {cloze.blanks.map((b, i) =>
                right[i] ? null : (
                  <li key={b.token}>
                    Du valde <strong>{cloze.chips[filled[i]!]}</strong>, rätt är <strong>{b.answer}</strong>.
                  </li>
                ),
              )}
            </ul>
          )}
          <p className="cloze__tip">Tryck på ett understruket ord för att se tecknet igen.</p>
          <button type="button" className="btn btn--big btn--block" onClick={next}>
            Nästa mening
          </button>
        </>
      ) : (
        <>
          <div className="cloze__chips">
            {cloze.chips.map((chip, i) => (
              <button
                key={i}
                type="button"
                className={`cloze__chip${used.has(i) ? ' is-used' : ''}`}
                onClick={() => place(i)}
                aria-pressed={used.has(i)}
                aria-label={used.has(i) ? `${chip}, placerad. Tryck för att ta tillbaka.` : undefined}
              >
                {chip}
              </button>
            ))}
          </div>
          <div className="cloze__actions">
            {canHint && (
              <button type="button" className="btn btn--quiet" onClick={() => setHints((h) => h + 1)}>
                Visa fler ord
              </button>
            )}
            <button type="button" className="btn" onClick={check} disabled={!complete}>
              Kontrollera
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Ett ord i facit. Ord som lexikonet kopplat till ett tecken går att trycka på för att se tecknet. */
function SignWord({ token, onOpen }: { token: ClozeToken; onOpen: (id: string) => void }) {
  if (!token.wordId) return <>{token.text}</>;
  const id = token.wordId;
  return (
    <button type="button" className="cloze__sign" onClick={() => onOpen(id)}>
      {token.text}
    </button>
  );
}

/** Hela meningen som facit, med tecknen understrukna. */
function SentenceAnswer({ phrase }: { phrase: Phrase }) {
  const lib = useLibrary();
  const openWord = useWordSheet();
  const tokens = useMemo(() => {
    const t = tokenize(phrase.text);
    matchTaggedWords(t, phrase.words, (id) => lib.byId.get(id));
    return t;
  }, [phrase, lib]);
  return (
    <p className="cloze__sentence is-checked">
      {tokens.map((t, i) => (t.word ? <SignWord key={i} token={t} onOpen={openWord} /> : <Fragment key={i}>{t.text}</Fragment>))}
    </p>
  );
}

/** Utan luckor: se meningen, visa texten och bedöm själv om du förstod. */
function RevealStep({ phrase, speed, onAnswer }: { phrase: Phrase; speed: number; onAnswer: (understood: boolean) => void }) {
  const [revealed, setRevealed] = useState(false);
  const ready = useTapGuard();
  return (
    <div className="step">
      <SentenceVideo phrase={phrase} speed={speed} />
      {revealed ? (
        <>
          <SentenceAnswer phrase={phrase} />
          <p className="cloze__tip">Tryck på ett understruket ord för att se tecknet igen.</p>
          <div className="actions actions--split">
            <button type="button" className="btn btn--good btn--big" onClick={() => ready() && onAnswer(true)}>
              Det förstod jag
            </button>
            <button type="button" className="btn btn--bad btn--big" onClick={() => ready() && onAnswer(false)}>
              Behöver öva mer
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="step__question">Vad betyder meningen?</p>
          <button type="button" className="btn btn--big btn--block" onClick={() => ready() && setRevealed(true)}>
            Visa meningen
          </button>
        </>
      )}
    </div>
  );
}
