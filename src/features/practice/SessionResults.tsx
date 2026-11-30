import type { ReactNode } from 'react';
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
  /** Visas under rubriken, t.ex. tiden och topplistan för handalfabetet */
  children?: ReactNode;
}

/**
 * Resultat efter en omgång. Ska rymmas på en mobilskärm: orden visas i två kolumner
 * och knapparna ligger alltid kvar längst ner.
 */
export function SessionResults({ title, items, onAgain, onDone, message, children }: Props) {
  const openWord = useWordSheet();
  const right = items.filter((i) => i.correct).length;
  const share = items.length ? Math.round((right / items.length) * 100) : 0;
  const moved = items.filter((i) => i.movedToLearned).length;
  const words = items.every((i) => i.word);
  const notes = [message, moved > 0 ? `${moved === 1 ? 'Ett ord flyttades' : `${moved} ord flyttades`} till Kan.` : '']
    .filter(Boolean)
    .join(' ');

  return (
    <div className="results">
      <header className="results__head">
        <p className="results__kicker">{title}</p>
        <h1 className="results__title">
          {right} av {items.length} rätt
        </h1>
        <div className="results__meter" role="img" aria-label={`${share} procent rätt`}>
          <span style={{ width: `${share}%` }} />
        </div>
        {notes && <p className="results__message">{notes}</p>}
      </header>

      {children}

      <ul className={`results__list${words ? ' results__list--words' : ''}`}>
        {items.map((item, i) => {
          const content = (
            <>
              <span className={`result-mark ${item.correct ? 'is-right' : 'is-wrong'}`} aria-label={item.correct ? 'Rätt' : 'Fel'}>
                <Icon name={item.correct ? 'check' : 'close'} size={14} />
              </span>
              <span className="result__text">
                <span className={item.word ? 'result__word' : 'result__sentence'}>{item.word ? item.word.word : item.text}</span>
                {(item.detail || item.word?.description) && <span className="result__detail">{item.detail ?? item.word?.description}</span>}
              </span>
              {item.movedToLearned && (
                <span className="result__learned" title="Flyttades till Kan" aria-label="Flyttades till Kan">
                  <Icon name="check" size={12} />
                  Kan
                </span>
              )}
            </>
          );
          return (
            <li key={item.word?.id ?? `${i}-${item.text}`}>
              {item.word ? (
                <button type="button" className="result" onClick={() => openWord(item.word!.id)}>
                  {content}
                </button>
              ) : (
                <div className="result">{content}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="results__actions">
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
