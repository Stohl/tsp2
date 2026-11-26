/**
 * Kort besked efter ett svar. Ingen knapp – nästa fråga kommer av sig själv, och strecket under
 * visar hur länge det är kvar. (På datorn går det att trycka Enter för att gå vidare direkt.)
 */
export function AnswerFeedback({ correct, answer, duration }: { correct: boolean; answer: string; duration: number }) {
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
      <span className="feedback__timer" style={{ animationDuration: `${duration}ms` }} aria-hidden="true" />
    </div>
  );
}
