import { useEffect, useMemo, useRef, useState } from 'react';
import type { Word } from '../../data/types';
import { pickChoices } from '../../lib/session';
import { SignVideo } from '../../components/SignVideo';
import { useStore } from '../../state/store';
import { useTapGuard } from '../../components/useTapGuard';
import { AnswerFeedback } from './AnswerFeedback';

interface Props {
  word: Word;
  pool: Word[];
  fallback: Word[];
  onAnswer: (correct: boolean) => void;
  /** Saknas för ord som redan är i Kan; knappen döljs men tar samma plats */
  onMarkLearned?: () => void;
  /** Visa ordets varianter i videon (standard). Handalfabetet visar bara bokstaven. */
  withVariants?: boolean;
  /** Sudda munnen, så att man läser handen (handalfabetet) */
  maskMouth?: boolean;
  /** Visa alla dessa som svarsalternativ i ett rutnät i stället för fyra knappar (handalfabetet, A–Ö) */
  allChoices?: Word[];
  /** Hur länge rätt och fel svar visas (ms). Handalfabetet går snabbare. */
  pauseRight?: number;
  pauseWrong?: number;
}

/** Hur länge svaret visas innan nästa fråga (ms). Vid fel svar spelas rätt tecken igen, så det visas längre. */
export const PAUSE_RIGHT = 1500;
export const PAUSE_WRONG = 5000;

/** Se tecknet: videon visas och man väljer rätt ord av fyra. Nästa fråga kommer automatiskt. */
export function ChoiceStep({
  word,
  pool,
  fallback,
  onAnswer,
  onMarkLearned,
  withVariants = true,
  maskMouth = false,
  pauseRight = PAUSE_RIGHT,
  pauseWrong = PAUSE_WRONG,
  allChoices,
}: Props) {
  const choices = useMemo(() => allChoices ?? pickChoices(word, pool, fallback), [allChoices, word, pool, fallback]);
  const letters = !!allChoices;
  const [picked, setPicked] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const ready = useTapGuard();
  const correct = picked === word.id;

  useEffect(() => () => clearTimeout(timer.current), []);

  const choiceLoop = useStore((s) => s.settings.choiceLoop);
  // Rätt svar: videon stannar. Fel svar: videon spelas igen från början och upprepas medan rätt svar visas.
  const wrong = !!picked && picked !== word.id;

  const choose = (id: string) => {
    if (picked || !ready()) return;
    setPicked(id);
    const isRight = id === word.id;
    timer.current = setTimeout(() => onAnswer(isRight), isRight ? pauseRight : pauseWrong);
  };

  // Tangentbord: 1–4 väljer alternativ (handalfabetet: bokstavens tangent), Enter går vidare direkt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      const typed = letters && e.key.length === 1 ? choices.find((c) => c.word.toLowerCase() === e.key.toLowerCase()) : undefined;
      if (!picked && typed) choose(typed.id);
      else if (!picked && !letters && n >= 1 && n <= choices.length) choose(choices[n - 1].id);
      else if (picked && e.key === 'Enter') {
        clearTimeout(timer.current);
        onAnswer(correct);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="step">
      <SignVideo
        word={word}
        loop={choiceLoop || wrong}
        paused={!!picked && !wrong}
        restartToken={wrong ? 1 : 0}
        withVariants={withVariants}
        maskMouth={maskMouth}
      />
      <h2 className="step__question">Vilket ord är det?</h2>
      <div className={letters ? 'letter-grid' : 'choices'}>
        {choices.map((c, i) => {
          const state = !picked ? '' : c.id === word.id ? 'is-right' : c.id === picked ? 'is-wrong' : 'is-faded';
          return (
            <button
              key={c.id}
              type="button"
              className={`${letters ? 'letter-grid__key' : 'choice'} ${state}`}
              disabled={!!picked}
              onClick={() => choose(c.id)}
              aria-keyshortcuts={letters ? c.word : String(i + 1)}
            >
              {letters ? (
                c.word
              ) : (
                <>
                  <span className="choice__word">{c.word}</span>
                  {c.description && <span className="choice__desc">{c.description}</span>}
                </>
              )}
            </button>
          );
        })}
      </div>
      <div className="step__after">
        {picked ? (
          <AnswerFeedback correct={correct} answer={word.word} duration={correct ? pauseRight : pauseWrong} />
        ) : (
          <button
            type="button"
            className={`btn btn--text step__learned${onMarkLearned ? '' : ' is-placeholder'}`}
            aria-hidden={!onMarkLearned || undefined}
            tabIndex={onMarkLearned ? undefined : -1}
            onClick={() => ready() && onMarkLearned?.()}
          >
            Jag kan det redan
          </button>
        )}
      </div>
    </div>
  );
}
