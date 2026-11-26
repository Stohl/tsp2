import type { Word } from '../../data/types';
import { Icon } from '../../components/Icon';
import { useWordSheet } from '../word/WordSheet';

export interface ResultItem {
  word?: Word;
  /** Text som visas när det inte är ett ord, t.ex. en mening */
  text?: string;
  detail?: string;
  correct: boolean;
  movedToLearned?: boolean;
}

interface Props {
  title: string;
  items: ResultItem[];
  onAgain?: () => void;
  onDone: () => void;
  /** Extra meddelande, t.ex. att en bokstaveringsruta klarades */
  message?: string;
}

export function SessionResults({ title, items, onAgain, onDone, message }: Props) {
  const openWord = useWordSheet();
  const right = items.filter((i) => i.correct).length;
  const share = items.length ? Math.round((right / items.length) * 100) : 0;
  const moved = items.filter((i) => i.movedToLearned).length;

  return (
    <div className="results">
      <p className="results__kicker">{title}</p>
      <h1 className="results__title">
        {right} av {items.length} rätt
      </h1>
      <div className="results__meter" role="img" aria-label={`${share} procent rätt`}>
        <span style={{ width: `${share}%` }} />
      </div>
      {message && <p className="results__message">{message}</p>}
      {moved > 0 && (
        <p className="results__message">
          {moved === 1 ? 'Ett ord flyttades' : `${moved} ord flyttades`} till Lärda.
        </p>
      )}

      <ul className="rows results__list">
        {items.map((item, i) => {
          const content = (
            <>
              <span className={`result-mark ${item.correct ? 'is-right' : 'is-wrong'}`} aria-label={item.correct ? 'Rätt' : 'Fel'}>
                <Icon name={item.correct ? 'check' : 'close'} size={16} />
              </span>
              <span className="row__text">
                <span className={`row__title${item.word ? ' row__title--gloss' : ''}`}>{item.word ? item.word.word : item.text}</span>
                {(item.detail || item.word?.description) && <span className="row__detail">{item.detail ?? item.word?.description}</span>}
              </span>
              {item.movedToLearned && <span className="tag tag--learned">Till lärda</span>}
            </>
          );
          return (
            <li key={item.word?.id ?? `${i}-${item.text}`}>
              {item.word ? (
                <button type="button" className="row" onClick={() => openWord(item.word!.id)}>
                  {content}
                </button>
              ) : (
                <div className="row">{content}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="actions results__actions">
        {onAgain && (
          <button type="button" className="btn btn--big" onClick={onAgain}>
            Öva igen
          </button>
        )}
        <button type="button" className={`btn btn--big ${onAgain ? 'btn--quiet' : ''}`} onClick={onDone}>
          Klar
        </button>
      </div>
    </div>
  );
}
