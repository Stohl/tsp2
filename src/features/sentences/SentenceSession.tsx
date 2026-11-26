import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { usePhrases } from '../../data/hooks';
import type { Phrase } from '../../data/types';
import { useStore } from '../../state/store';
import { SENTENCE_LEVELS, availablePhrases, buildSentenceSession, levelLabel } from '../../lib/sentences';
import { EmptyState, LoadError, Segments, Spinner } from '../../components/ui';
import { PreloadVideo, Video } from '../../components/Video';
import { SessionTop } from '../practice/PracticePage';
import { SessionResults } from '../practice/SessionResults';
import { useLearnedIds } from './SentencesPage';
import { useTapGuard } from '../../components/useTapGuard';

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
  return <Round key={round} title={title} available={available} onAgain={() => setRound((r) => r + 1)} />;
}

function Round({ title, available, onAgain }: { title: string; available: Phrase[]; onAgain: () => void }) {
  const navigate = useNavigate();
  const setSentenceResult = useStore((s) => s.setSentenceResult);
  const [items] = useState(() => buildSentenceSession(available, useStore.getState().sentences));
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<(boolean | null)[]>(() => items.map(() => null));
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

  return (
    <main className="main session">
      <SessionTop title={title} onExit={exit}>
        <Segments results={results} current={index} />
      </SessionTop>
      <SentenceStep key={items[index].id} phrase={items[index]} onAnswer={answer} />
      <PreloadVideo src={items[index + 1]?.video} />
    </main>
  );
}

function SentenceStep({ phrase, onAnswer }: { phrase: Phrase; onAnswer: (understood: boolean) => void }) {
  const [revealed, setRevealed] = useState(false);
  const ready = useTapGuard();
  return (
    <div className="step">
      {phrase.video ? (
        <Video src={phrase.video} label="Meningen tecknas" />
      ) : (
        <div className="video video--missing">Ingen video finns för den här meningen.</div>
      )}
      {revealed ? (
        <>
          <p className="sentence">{phrase.text}</p>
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
