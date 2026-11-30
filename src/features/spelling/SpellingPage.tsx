import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlphabetLeaderboard, formatSeconds } from './AlphabetLeaderboard';
import { useLibrary } from '../../data/hooks';
import { useStore } from '../../state/store';
import { SPELLING_RANGES, SPELLING_SPEEDS, spellingBoxId, speedLabel, wordsInRange } from '../../lib/spelling';
import { Attribution, PageHeader, Sheet, Switch } from '../../components/ui';
import { Icon } from '../../components/Icon';

export function SpellingPage() {
  const lib = useLibrary();
  const done = useStore((s) => s.spellingDone);
  const masked = useStore((s) => s.settings.maskMouthSpelling);
  const update = useStore((s) => s.updateSettings);
  const total = SPELLING_SPEEDS.length * SPELLING_RANGES.length;
  const alphabetCount = lib.alphabet.length;
  const alphabetResults = useStore((s) => s.alphabetResults);
  const best = useStore((s) => s.alphabetTimes[0]);
  const [topOpen, setTopOpen] = useState(false);
  const lastResult = (mode: 'teckna' | 'se') => {
    const r = alphabetResults[mode];
    return r ? `Senast ${r.correct} av ${r.total}` : 'Inte gjord än';
  };

  return (
    <main className="main">
      <PageHeader title="Bokstavering" back="/" />
      <section className="alphabet" aria-labelledby="alphabet-title">
        <h2 id="alphabet-title" className="alphabet__title">
          Handalfabetet
        </h2>
        <p className="alphabet__text">Titta på alla {alphabetCount} bokstäver från A till Ö, eller öva på dem i slumpad ordning.</p>
        <Link to="/bokstavering/alfabetet" className="btn btn--quiet alphabet__watch">
          <Icon name="play" size={16} /> Titta på hela alfabetet
        </Link>
        <div className="alphabet__actions">
          <div className="alphabet__action">
            <Link to="/ova/teckna?handalfabet" className="btn">
              Teckna själv
            </Link>
            <span className="alphabet__result">{lastResult('teckna')}</span>
          </div>
          <div className="alphabet__action">
            <Link to="/ova/se?handalfabet" className="btn btn--quiet">
              Se tecknet
            </Link>
            <span className="alphabet__result">{lastResult('se')}</span>
            {best && (
              <button type="button" className="alphabet__best" onClick={() => setTopOpen(true)}>
                Bästa tid {formatSeconds(best.ms)}
              </button>
            )}
          </div>
        </div>
      </section>
      <Sheet open={topOpen} onClose={() => setTopOpen(false)} title="Handalfabetet, Se tecknet">
        <p className="alphabet__top-intro">De tio snabbaste omgångarna. Varje fel ger tre sekunder extra.</p>
        <AlphabetLeaderboard />
      </Sheet>

      <p className="lead">
        Många ord bokstaveras i teckenspråk, och det kan gå fort. Välj hastighet och ordlängd. Har du alla rätt i en omgång blir
        rutan grön. Du har klarat {done.length} av {total}.
      </p>

      <div className="settings spell-settings">
        <Switch
          label="Dölj munnen"
          description="Ansiktet suddas i videon så att du läser bokstäverna på handen, inte på munnen. Gäller också Se tecknet med handalfabetet."
          checked={masked}
          onChange={(on) => update({ maskMouthSpelling: on })}
        />
      </div>

      <div className="spell-grid" role="table" aria-label="Välj hastighet och ordlängd">
        <div role="row" className="spell-grid__row spell-grid__row--head">
          <span role="columnheader" className="spell-grid__corner">
            Ordlängd
          </span>
          {SPELLING_SPEEDS.map((s) => (
            <span key={s} role="columnheader" className="spell-grid__speed">
              {speedLabel(s)}
            </span>
          ))}
        </div>
        {SPELLING_RANGES.map((range) => {
          const count = wordsInRange(lib.spellingWords, range).length;
          return (
            <div role="row" key={range.id} className="spell-grid__row">
              <span role="rowheader" className="spell-grid__range">
                <strong>{range.id.replace('-plus', '+').replace('-', '–')}</strong>
                <span>{count} ord</span>
              </span>
              {SPELLING_SPEEDS.map((speed) => {
                const id = spellingBoxId(speed, range);
                const isDone = done.includes(id);
                return (
                  <span role="cell" key={id}>
                    <Link
                      to={`/bokstavering/${speed}/${range.id}`}
                      className={`spell-cell${isDone ? ' is-done' : ''}`}
                      aria-label={`${range.label} i hastighet ${speedLabel(speed)}${isDone ? ', klarad' : ''}`}
                    >
                      {isDone ? <Icon name="check" size={22} /> : <Icon name="play" size={18} />}
                    </Link>
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <Attribution />
    </main>
  );
}
