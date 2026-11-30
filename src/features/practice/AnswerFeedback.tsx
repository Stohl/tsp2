/**
 * Kort besked efter ett svar. Ingen knapp – nästa fråga kommer av sig själv, och strecket under
 * visar hur länge det är kvar. (På datorn går det att trycka Enter för att gå vidare direkt.)
 */
export function AnswerFeedback({
  correct,
  answer,
  duration,
  hint,
}: {
  correct: boolean;
  answer: string;
  /** Tid till nästa fråga (ms). Saknas den går man inte vidare av sig själv, och strecket visas inte. */
  duration?: number;
  /** Kort uppmaning under beskedet, t.ex. vad man ska göra för att gå vidare */
  hint?: string;
}) {
  return (
    <div className={`feedback ${correct ? 'is-right' : 'is-wrong'}`} role="status">
      <p className="feedback__text">
        {correct ? (
          'Rätt!'
        ) : (
          <>
            Rätt svar: <strong className="feedback__answer">{answer}</strong>
          </>
        )}
      </p>
      {hint && <p className="feedback__hint">{hint}</p>}
      {duration !== undefined && (
        <span className="feedback__timer" style={{ animationDuration: `${duration}ms` }} aria-hidden="true" />
      )}
    </div>
  );
}
