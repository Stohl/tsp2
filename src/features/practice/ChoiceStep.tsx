import { useEffect, useMemo, useRef, useState } from 'react';
import type { Word } from '../../data/types';
import { pickChoices } from '../../lib/session';
import { SignVideo } from '../../components/SignVideo';

interface Props {
  word: Word;
  pool: Word[];
  fallback: Word[];
  onAnswer: (correct: boolean) => void;
  onMarkLearned: () => void;
}

/** Hur länge rätt svar visas innan nästa fråga (ms). Vid fel svar dubbelt så länge. */
const PAUSE_RIGHT = 1500;
const PAUSE_WRONG = 3000;

/** Se tecknet: videon visas och man väljer rätt ord av fyra. */
export function ChoiceStep({ word, pool, fallback, onAnswer, onMarkLearned }: Props) {
  const choices = useMemo(() => pickChoices(word, pool, fallback), [word, pool, fallback]);
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const correct = picked === word.id;

  useEffect(() => () => clearTimeout(timer.current), []);

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    const isRight = id === word.id;
    timer.current = setTimeout(() => onAnswer(isRight), isRight ? PAUSE_RIGHT : PAUSE_WRONG);
  };

  const proceed = () => {
    clearTimeout(timer.current);
    onAnswer(correct);
  };

  // Tangentbord: 1–4 väljer alternativ, Enter går vidare
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (!picked && n >= 1 && n <= choices.length) choose(choices[n - 1].id);
      else if (picked && e.key === 'Enter') proceed();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="step">
      <SignVideo word={word} />
      <h2 className="step__question">Vilket ord är det?</h2>
      <div className="choices">
        {choices.map((c, i) => {
          const state = !picked ? '' : c.id === word.id ? 'is-right' : c.id === picked ? 'is-wrong' : 'is-faded';
          return (
            <button key={c.id} type="button" className={`choice ${state}`} onClick={() => choose(c.id)} aria-keyshortcuts={String(i + 1)}>
              <span className="choice__word">{c.word}</span>
              {c.description && <span className="choice__desc">{c.description}</span>}
            </button>
          );
        })}
      </div>
      <div className="step__after" aria-live="polite">
        {picked ? (
          <button type="button" className={`btn btn--big btn--block ${correct ? 'btn--good' : ''} step__next`} onClick={proceed}>
            {correct ? 'Rätt! Nästa' : `Rätt svar: ${word.word}. Nästa`}
          </button>
        ) : (
          <button type="button" className="btn btn--text step__learned" onClick={onMarkLearned}>
            Placera i lärda ord
          </button>
        )}
      </div>
    </div>
  );
}
