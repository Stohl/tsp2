import { useEffect, useState } from 'react';
import type { Word } from '../../data/types';
import { SignVideo } from '../../components/SignVideo';
import { useTapGuard } from '../../components/useTapGuard';

interface Props {
  word: Word;
  /** Sekunder innan videon visas. 0 = direkt. */
  countdown: number;
  onAnswer: (correct: boolean) => void;
  /** Saknas för ord som redan är i Kan; knappen döljs men tar samma plats */
  onMarkLearned?: () => void;
  /** Visa ordets varianter i videon (standard). Handalfabetet visar bara bokstaven. */
  withVariants?: boolean;
}

/** Teckna själv: ordet visas, man tecknar under nedräkningen och jämför sedan med videon. */
export function FlashcardStep({ word, countdown, onAnswer, onMarkLearned, withVariants = true }: Props) {
  const [revealed, setRevealed] = useState(countdown <= 0);
  const [left, setLeft] = useState(countdown);
  const ready = useTapGuard();
  const answer = (correct: boolean) => ready() && onAnswer(correct);

  useEffect(() => {
    if (revealed) return;
    const started = Date.now();
    const tick = setInterval(() => {
      const remaining = countdown - Math.floor((Date.now() - started) / 1000);
      if (remaining <= 0) {
        clearInterval(tick);
        setRevealed(true);
      } else setLeft(remaining);
    }, 200);
    return () => clearInterval(tick);
  }, [revealed, countdown]);

  // Tangentbord: mellanslag visar videon, pil höger = kunde, pil vänster = behöver öva mer
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, button')) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed && e.key === 'ArrowRight') answer(true);
      else if (revealed && e.key === 'ArrowLeft') answer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="step">
      <div className="step__word">
        <span className="gloss">{word.word}</span>
        {word.description && <span className="gloss__desc">{word.description}</span>}
      </div>

      {revealed ? (
        <SignVideo word={word} withVariants={withVariants} />
      ) : (
        <div className="countdown" style={{ ['--duration' as string]: `${countdown}s` }}>
          <p className="countdown__prompt">Teckna ordet</p>
          <span className="countdown__number" aria-hidden="true">
            {left}
          </span>
          <span className="countdown__bar" aria-hidden="true" />
          <button type="button" className="btn btn--quiet countdown__skip" onClick={() => setRevealed(true)}>
            Visa tecknet nu
          </button>
        </div>
      )}

      <div className="step__answers" aria-hidden={!revealed}>
        <div className="actions actions--split">
          <button type="button" className="btn btn--good btn--big" disabled={!revealed} onClick={() => answer(true)}>
            Det kunde jag
          </button>
          <button type="button" className="btn btn--bad btn--big" disabled={!revealed} onClick={() => answer(false)}>
            Behöver öva mer
          </button>
        </div>
        <button
          type="button"
          className={`btn btn--text step__learned${onMarkLearned ? '' : ' is-placeholder'}`}
          aria-hidden={!onMarkLearned || undefined}
          tabIndex={onMarkLearned ? undefined : -1}
          disabled={!revealed}
          onClick={() => ready() && onMarkLearned?.()}
        >
          Jag kan det redan
        </button>
      </div>
    </div>
  );
}
