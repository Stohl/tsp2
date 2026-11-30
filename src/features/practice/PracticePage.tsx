import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { relatedWords } from '../../data/load';
import type { Library, Word } from '../../data/types';
import { ALPHABET_PENALTY_MS, useStore } from '../../state/store';
import { buildAlphabetSession, buildListSession, buildPracticeSession, buildReviewSession } from '../../lib/session';
import { EmptyState, Segments } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { PreloadVideo } from '../../components/Video';
import { FlashcardStep } from './FlashcardStep';
import { ChoiceStep } from './ChoiceStep';
import { SessionResults, type ResultItem } from './SessionResults';
import type { AnswerTime } from './ChoiceStep';
import { AlphabetScore } from '../spelling/AlphabetLeaderboard';

export type PracticeMode = 'teckna' | 'se';

export const MODE_TITLES: Record<PracticeMode, string> = {
  teckna: 'Teckna själv',
  se: 'Se tecknet',
};

/**
 * Handalfabetet går snabbare: högst 2 s nedräkning i Teckna själv, och i Se tecknet kommer nästa bokstav
 * direkt efter rätt svar (rätt bokstav blinkar grönt en kort stund). Vid fel visas rätt bokstav, och man
 * går vidare när man har svarat rätt (se ChoiceStep).
 */
const ALPHABET_COUNTDOWN = 2;
const ALPHABET_PAUSE_RIGHT = 300;

/**
 * /ova/teckna och /ova/se. Med ?listor=a,b körs en stor övning med alla ord i listorna (från Lekrummet),
 * med ?repetera bara ord du kan och med ?handalfabet hela handalfabetet i bokstavsordning (från Bokstavering).
 */
export function PracticePage() {
  const { mode } = useParams();
  const [params] = useSearchParams();
  const [round, setRound] = useState(0);
  if (mode !== 'teckna' && mode !== 'se') return <Navigate to="/" replace />;
  const listIds = params.get('listor')?.split(',').filter(Boolean) ?? [];
  const review = params.has('repetera');
  const alphabet = params.has('handalfabet');
  return (
    <Session
      key={`${mode}-${round}-${listIds.join()}-${review}-${alphabet}`}
      mode={mode}
      listIds={listIds}
      review={review}
      alphabet={alphabet}
      onAgain={() => setRound((r) => r + 1)}
    />
  );
}

function wordsForLists(lib: Library, listIds: string[]): string[] {
  const custom = useStore.getState().customLists;
  return listIds.flatMap((id) => lib.listById.get(id)?.wordIds ?? custom.find((l) => l.id === id)?.wordIds ?? []);
}

function Session({
  mode,
  listIds,
  review,
  alphabet,
  onAgain,
}: {
  mode: PracticeMode;
  listIds: string[];
  review: boolean;
  alphabet: boolean;
  onAgain: () => void;
}) {
  const lib = useLibrary();
  const navigate = useNavigate();
  const answer = useStore((s) => s.answer);
  const markLearned = useStore((s) => s.markLearned);
  const recordListSession = useStore((s) => s.recordListSession);
  const recordAlphabet = useStore((s) => s.recordAlphabet);
  const recordAlphabetTime = useStore((s) => s.recordAlphabetTime);
  // Handalfabetet i Se tecknet: summerad tid och antal fel, och platsen på topplistan när omgången är klar
  const timing = useRef({ ms: 0, errors: 0 });
  const [score, setScore] = useState<{ ms: number; errors: number; place: number } | null>(null);
  const timeRecorded = useRef(false);
  const isLarge = listIds.length > 0;
  const exitTo = isLarge ? '/lekrummet' : alphabet ? '/bokstavering' : '/';

  // Orden väljs en gång när övningen startar och ändras inte under tiden.
  const [words] = useState<Word[]>(() => {
    const { words: progress, settings } = useStore.getState();
    if (isLarge) return buildListSession(lib, wordsForLists(lib, listIds));
    if (alphabet) return buildAlphabetSession(lib);
    if (review) return buildReviewSession(lib, progress, { system: settings.system });
    return buildPracticeSession(lib, progress, { reviewCount: settings.reviewCount, system: settings.system });
  });
  const title = review
    ? `${MODE_TITLES[mode]}, repetition`
    : alphabet
      ? `${MODE_TITLES[mode]}, handalfabetet`
      : MODE_TITLES[mode];
  /** Ord som används som felaktiga svarsalternativ i Se tecknet. Handalfabetet: bara andra bokstäver. */
  const choicePool = useMemo(() => {
    if (alphabet) return words;
    const progress = useStore.getState().words;
    return [...words, ...lib.words.filter((w) => (progress[w.id]?.level ?? 0) > 0)];
  }, [lib, words, alphabet]);
  const fallbackChoices = useMemo(
    () => (alphabet ? words : lib.lists.flatMap((l) => l.wordIds.map((id) => lib.byId.get(id)!))),
    [lib, words, alphabet],
  );

  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => words.map(() => null));
  const [moved, setMoved] = useState<Set<string>>(new Set());
  const done = index >= words.length;

  // Spara statistik för listorna i Lekrummet när övningen avslutas (även om man går ur halvvägs).
  const latest = useRef(results);
  latest.current = results;
  const recorded = useRef(false);
  const record = () => {
    if (!isLarge || recorded.current) return;
    const answered = latest.current.filter((r) => r !== null);
    if (answered.length === 0) return;
    recorded.current = true;
    recordListSession(listIds, answered.filter(Boolean).length, answered.length);
  };
  useEffect(() => {
    if (done) record();
    // Handalfabetet: en hel omgång sparas som senaste resultat (visas på Bokstavering)
    if (done && alphabet) recordAlphabet(mode, results.filter(Boolean).length, words.length);
    // Tiden: tre sekunder extra per fel. Bara hela omgångar kommer med på topplistan.
    if (done && alphabet && mode === 'se' && !timeRecorded.current) {
      timeRecorded.current = true;
      const { ms, errors } = timing.current;
      const total = Math.round(ms + errors * ALPHABET_PENALTY_MS);
      setScore({ ms: total, errors, place: recordAlphabetTime(total, errors) });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => record(), []);

  const next = (correct: boolean, learned: boolean) => {
    const word = words[index];
    setResults((r) => r.map((x, i) => (i === index ? correct : x)));
    if (learned) setMoved((m) => new Set(m).add(word.id));
    setIndex((i) => i + 1);
  };

  const onAnswer = (correct: boolean, time?: AnswerTime) => {
    const word = words[index];
    // Bokstäverna hör inte till Lär mig/Kan
    if (alphabet) {
      if (time) {
        timing.current.ms += time.ms;
        timing.current.errors += time.misses;
      }
      return next(correct, false);
    }
    const { becameLearned } = answer(
      word.id,
      correct,
      relatedWords(lib, word).map((w) => w.id),
    );
    next(correct, becameLearned);
  };

  const onMarkLearned = () => {
    const word = words[index];
    markLearned(
      word.id,
      relatedWords(lib, word).map((w) => w.id),
    );
    next(true, true);
  };

  if (words.length === 0) {
    return (
      <main className="main">
        <SessionTop title={title} onExit={() => navigate(exitTo)} />
        <EmptyState
          title="Inga ord att öva på"
          action={
            <Link to="/listor" className="btn">
              Välj ordlistor
            </Link>
          }
        >
          <p>Lägg till ord i Lär mig, till exempel genom att välja en ordlista. Sedan kan du börja öva.</p>
        </EmptyState>
      </main>
    );
  }

  if (done) {
    const items: ResultItem[] = words.map((w, i) => ({ word: w, correct: !!results[i], movedToLearned: moved.has(w.id) }));
    return (
      <main className="main">
        <SessionResults
          title={title}
          items={items}
          onAgain={isLarge ? undefined : onAgain}
          onDone={() => navigate(exitTo)}
        >
          {score && <AlphabetScore {...score} />}
        </SessionResults>
      </main>
    );
  }

  const word = words[index];
  const { words: progress, settings } = useStore.getState();
  // Ett ord man aldrig övat och inte lagt i Kan visas direkt (om inställningen är på)
  const p = progress[word.id];
  const firstTime = !p?.correct && !p?.incorrect && !p?.points && (p?.level ?? 0) < 2;
  // "Jag kan det redan" behövs inte för ord som redan är i Kan, och inte för bokstäverna
  const markLearnedHandler = !alphabet && (p?.level ?? 0) < 2 ? onMarkLearned : undefined;

  return (
    <main className="main session">
      <SessionTop title={title} onExit={() => navigate(exitTo)}>
        <Segments results={results} current={index} />
      </SessionTop>

      {mode === 'teckna' ? (
        <FlashcardStep
          key={word.id}
          word={word}
          countdown={
            alphabet
              ? Math.min(settings.countdown, ALPHABET_COUNTDOWN)
              : isLarge || !(firstTime && settings.skipCountdownFirstTime)
                ? settings.countdown
                : 0
          }
          onAnswer={onAnswer}
          onMarkLearned={markLearnedHandler}
          withVariants={!alphabet}
        />
      ) : (
        <ChoiceStep
          // Handalfabetet: samma steg för alla bokstäver, så att textrutan behåller fokus (tangentbordet stängs inte)
          key={alphabet ? 'alphabet' : word.id}
          word={word}
          pool={choicePool}
          fallback={fallbackChoices}
          onAnswer={onAnswer}
          onMarkLearned={markLearnedHandler}
          withVariants={!alphabet}
          maskMouth={alphabet && settings.maskMouthSpelling}
          allChoices={alphabet ? lib.alphabet : undefined}
          pauseRight={alphabet ? ALPHABET_PAUSE_RIGHT : undefined}
        />
      )}
      <PreloadVideo src={words[index + 1]?.video} />
    </main>
  );
}

export function SessionTop({ title, onExit, children }: { title: string; onExit: () => void; children?: React.ReactNode }) {
  return (
    <header className="session-top">
      <button type="button" className="icon-btn" aria-label="Avsluta övningen" onClick={onExit}>
        <Icon name="close" />
      </button>
      {children ?? <span className="session-top__title">{title}</span>}
      <span className="visually-hidden">{title}</span>
    </header>
  );
}
