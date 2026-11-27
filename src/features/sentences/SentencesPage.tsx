import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLibrary, usePhrases } from '../../data/hooks';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { SENTENCE_LEVELS, availablePhrases, levelLabel, wordsThatUnlockMost } from '../../lib/sentences';
import { Attribution, EmptyState, LoadError, PageHeader, Spinner, Switch } from '../../components/ui';
import { Icon } from '../../components/Icon';

export function useLearnedIds() {
  const progress = useStore((s) => s.words);
  return useMemo(() => new Set(Object.keys(progress).filter((id) => progress[id].level === 2)), [progress]);
}

export function SentencesPage() {
  const lib = useLibrary();
  const phrases = usePhrases();
  const learned = useLearnedIds();
  const results = useStore((s) => s.sentences);
  const progress = useStore((s) => s.words);
  const addToLearning = useStore((s) => s.addToLearning);
  const cloze = useStore((s) => s.settings.sentenceCloze);
  const updateSettings = useStore((s) => s.updateSettings);

  const available = useMemo(() => (phrases.data ? availablePhrases(phrases.data, learned) : []), [phrases.data, learned]);
  const unlock = useMemo(() => (phrases.data ? wordsThatUnlockMost(phrases.data, learned) : []), [phrases.data, learned]);

  return (
    <main className="main">
      <PageHeader title="Meningar" back="/" />
      <p className="lead">
        Se meningen tecknas och fyll i orden som saknas. Resten av meningen är dold, men du kan visa fler ord om du kör fast.
        En mening blir tillgänglig när du kan alla tecken som Teckenspråkslexikon har kopplat till den. Det är inte alltid
        varje ord i den svenska meningen. Nivåerna kommer också från lexikonet.
      </p>

      <div className="settings spell-settings">
        <Switch
          label="Fyll i luckor"
          description="Av: hela meningen visas när du trycker på Visa meningen, och du bedömer själv om du förstod."
          checked={cloze}
          onChange={(on) => updateSettings({ sentenceCloze: on })}
        />
      </div>

      {phrases.error ? (
        <LoadError message={phrases.error} retry={phrases.retry} />
      ) : !phrases.data ? (
        <Spinner label="Laddar meningar" />
      ) : learned.size === 0 ? (
        <EmptyState
          title="Inga meningar än"
          action={
            <Link to="/ova/teckna" className="btn">
              Öva på ord
            </Link>
          }
        >
          <p>Lär dig ord med Teckna själv eller Se tecknet först. Meningarna dyker upp när du kan orden i dem.</p>
        </EmptyState>
      ) : (
        <>
          <div className="level-grid">
            {SENTENCE_LEVELS.map((level) => {
              const inLevel = available.filter((p) => p.level === level);
              const understood = inLevel.filter((p) => results[p.id]).length;
              const content = (
                <>
                  <span className="level-tile__name">{levelLabel(level)}</span>
                  <span className="level-tile__count">
                    <strong>{understood}</strong> av {inLevel.length} förstådda
                  </span>
                  <span className="level-tile__bar">
                    <span style={{ width: inLevel.length ? `${(understood / inLevel.length) * 100}%` : 0 }} />
                  </span>
                </>
              );
              return inLevel.length > 0 ? (
                <Link key={level} to={`/meningar/${level}`} className="level-tile">
                  {content}
                </Link>
              ) : (
                <div key={level} className="level-tile is-empty" aria-disabled="true">
                  {content}
                </div>
              );
            })}
          </div>

          {unlock.length > 0 && (
            <section className="section">
              <h2 className="section__title">Ord som öppnar flest meningar</h2>
              <p className="muted small">Lägg till ett ord i Lär mig så kommer det med i nästa övning.</p>
              <ul className="rows unlock">
                {unlock.map(({ wordId, count }) => {
                  const word = lib.byId.get(wordId);
                  if (!word) return null;
                  const level = progress[wordId]?.level ?? 0;
                  return (
                    <li key={wordId} className="row">
                      <span className="row__text">
                        <span className="row__title row__title--gloss">{word.word}</span>
                        <span className="row__detail">
                          Öppnar {count} {count === 1 ? 'mening' : 'meningar'}
                        </span>
                      </span>
                      {level === 1 ? (
                        <span className="tag tag--learning">Lär mig</span>
                      ) : (
                        <button
                          type="button"
                          className="btn btn--small btn--quiet"
                          onClick={() => {
                            addToLearning([wordId], { first: true });
                            toast(`${word.word} lades till i Lär mig`);
                          }}
                        >
                          <Icon name="plus" size={16} /> Lägg till
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </>
      )}
      <Attribution />
    </main>
  );
}
