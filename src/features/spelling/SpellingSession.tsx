import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import type { Word } from '../../data/types';
import { useStore } from '../../state/store';
import {
  SPELLING_RANGES,
  SPELLING_SPEEDS,
  buildSpellingSession,
  spellingBoxId,
  spellingChoices,
  speedLabel,
} from '../../lib/spelling';
import { EmptyState, Segments } from '../../components/ui';
import { PreloadVideo, Video } from '../../components/Video';
import { Icon } from '../../components/Icon';
import { SessionTop } from '../practice/PracticePage';
import { SessionResults } from '../practice/SessionResults';
import { AnswerFeedback } from '../practice/AnswerFeedback';
import { PAUSE_RIGHT } from '../practice/ChoiceStep';

/** Fel svar visas längre så att man hinner läsa rätt ord. (Se tecknet har längre, där spelas videon igen.) */
const PAUSE_WRONG = 3000;
import { useTapGuard } from '../../components/useTapGuard';


export function SpellingSession() {
  const { speed: speedParam, range: rangeParam } = useParams();
  const [round, setRound] = useState(0);
  const speed = SPELLING_SPEEDS.find((s) => String(s) === speedParam);
  const range = SPELLING_RANGES.find((r) => r.id === rangeParam);
  if (!speed || !range) return <Navigate to="/bokstavering" replace />;
  return <Round key={round} speed={speed} rangeId={range.id} onAgain={() => setRound((r) => r + 1)} />;
}

function Round({ speed, rangeId, onAgain }: { speed: number; rangeId: string; onAgain: () => void }) {
  const lib = useLibrary();
  const navigate = useNavigate();
  const setSpellingDone = useStore((s) => s.setSpellingDone);
  const range = SPELLING_RANGES.find((r) => r.id === rangeId)!;
  const [words] = useState(() => buildSpellingSession(lib.spellingWords, range));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => words.map(() => null));
  const done = index >= words.length;
  const perfect = done && words.length > 0 && results.every((r) => r === true);
  const title = `Bokstavering ${speedLabel(speed)}`;

  useEffect(() => {
    if (perfect) setSpellingDone(spellingBoxId(speed, range));
  }, [perfect, setSpellingDone, speed, range]);

  if (words.length < 4) {
    return (
      <main className="main">
        <SessionTop title={title} onExit={() => navigate('/bokstavering')} />
        <EmptyState title="För få ord">
          <p>Det finns inte tillräckligt många bokstaverade ord med den här längden.</p>
        </EmptyState>
      </main>
    );
  }

  if (done) {
    return (
      <main className="main">
        <SessionResults
          title={`${title}, ${range.label}`}
          items={words.map((w, i) => ({ word: w, correct: !!results[i] }))}
          message={perfect ? 'Alla rätt – rutan är klar!' : 'Svara rätt på alla för att klara rutan.'}
          onAgain={onAgain}
          onDone={() => navigate('/bokstavering')}
        />
      </main>
    );
  }

  return (
    <main className="main session">
      <SessionTop title={title} onExit={() => navigate('/bokstavering')}>
        <Segments results={results} current={index} />
        <MaskToggle />
      </SessionTop>
      <SpellingStep
        key={words[index].id}
        word={words[index]}
        speed={speed}
        onAnswer={(correct) => {
          setResults((r) => r.map((x, i) => (i === index ? correct : x)));
          setIndex((i) => i + 1);
        }}
      />
      <PreloadVideo src={words[index + 1]?.video} />
    </main>
  );
}

function SpellingStep({ word, speed, onAnswer }: { word: Word; speed: number; onAnswer: (correct: boolean) => void }) {
  const lib = useLibrary();
  const maskMouth = useStore((s) => s.settings.maskMouthSpelling);
  const choices = useMemo(() => spellingChoices(word, lib.spellingWords), [word, lib]);
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const ready = useTapGuard();
  useEffect(() => () => clearTimeout(timer.current), []);
  const correct = picked === word.id;

  const choose = (id: string) => {
    if (picked || !ready()) return;
    setPicked(id);
    const isRight = id === word.id;
    timer.current = setTimeout(() => onAnswer(isRight), isRight ? PAUSE_RIGHT : PAUSE_WRONG);
  };

  return (
    <div className="step">
      <Video src={word.video} speed={speed} label="Bokstavering" maskMouth={maskMouth} />
      <h2 className="step__question">Vilket ord bokstaveras?</h2>
      <div className="choices choices--eight">
        {choices.map((c) => {
          const state = !picked ? '' : c.id === word.id ? 'is-right' : c.id === picked ? 'is-wrong' : 'is-faded';
          return (
            <button key={c.id} type="button" className={`choice ${state}`} disabled={!!picked} onClick={() => choose(c.id)}>
              <span className="choice__word">{c.word}</span>
            </button>
          );
        })}
      </div>
      <div className="step__after">
        {picked && <AnswerFeedback correct={correct} answer={word.word} duration={correct ? PAUSE_RIGHT : PAUSE_WRONG} />}
      </div>
    </div>
  );
}

/** Knapp för att visa eller dölja munnen i videon. */
function MaskToggle() {
  const masked = useStore((s) => s.settings.maskMouthSpelling);
  const update = useStore((s) => s.updateSettings);
  return (
    <button
      type="button"
      className="icon-btn"
      aria-pressed={masked}
      aria-label={masked ? 'Visa munnen i videon' : 'Dölj munnen i videon'}
      title={masked ? 'Munnen är dold' : 'Munnen syns'}
      onClick={() => update({ maskMouthSpelling: !masked })}
    >
      <Icon name={masked ? 'eyeOff' : 'eye'} />
    </button>
  );
}
