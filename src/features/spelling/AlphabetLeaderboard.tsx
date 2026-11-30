import { ALPHABET_PENALTY_MS, ALPHABET_TOP, useStore } from '../../state/store';

/** 41,3 s */
export const formatSeconds = (ms: number) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;

/** 30 nov */
const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T12:00:00`).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' }).replace('.', '');

/**
 * Topplistan för handalfabetet i Se tecknet, som på en gammal arkadmaskin: alltid tio rader,
 * tomma platser med streck. `highlight` är platsen för omgången man nyss gjorde (den blinkar).
 */
export function AlphabetLeaderboard({ highlight }: { highlight?: number }) {
  const times = useStore((s) => s.alphabetTimes);
  const rows = Array.from({ length: ALPHABET_TOP }, (_, i) => times[i]);

  return (
    <section className="arcade" aria-labelledby="arcade-title">
      <h2 id="arcade-title" className="arcade__title">
        Topp {ALPHABET_TOP}
      </h2>
      <ol className="arcade__list">
        {rows.map((t, i) => (
          <li key={i} className={`arcade__row${i === highlight ? ' is-new' : ''}${t ? '' : ' is-empty'}`}>
            <span className="arcade__rank">{i + 1}.</span>
            <span className="arcade__time">{t ? formatSeconds(t.ms) : '--,- s'}</span>
            <span className="arcade__errors">{t ? `${t.errors} fel` : ''}</span>
            <span className="arcade__date">{t ? formatDate(t.date) : ''}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Tiden för omgången man nyss gjorde, och var den hamnade på topplistan. */
export function AlphabetScore({ ms, errors, place }: { ms: number; errors: number; place: number }) {
  return (
    <div className="alphabet-score">
      <p className="alphabet-score__time">{formatSeconds(ms)}</p>
      <p className="alphabet-score__detail">
        {errors === 0 ? 'Inga fel!' : `Varav ${(errors * ALPHABET_PENALTY_MS) / 1000} s för ${errors} fel.`}{' '}
        {place === 0 ? 'Nytt rekord!' : place > 0 ? `Plats ${place + 1} på topplistan.` : 'Utanför topp 10 den här gången.'}
      </p>
      <AlphabetLeaderboard highlight={place >= 0 ? place : undefined} />
    </div>
  );
}
