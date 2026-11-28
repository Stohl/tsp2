import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStories } from '../../data/hooks';
import type { Story } from '../../data/types';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { Attribution, Confirm, LoadError, PageHeader, Spinner } from '../../components/ui';
import { Icon } from '../../components/Icon';

type SortKey = 'title' | 'signers' | 'watched' | 'learned' | 'length';
const SORTS: { id: SortKey; label: string }[] = [
  { id: 'learned', label: 'Andel ord du kan' },
  { id: 'length', label: 'Längd' },
  { id: 'title', label: 'Titel' },
  { id: 'watched', label: 'Senast sedd' },
  { id: 'signers', label: 'Tecknare' },
];

const SIGNER_FILTERS: { value: number; label: string; icon?: 'person' | 'people' }[] = [
  { value: 1, label: 'En tecknare', icon: 'person' },
  { value: 2, label: 'Två', icon: 'people' },
  { value: 0, label: 'Alla' },
];

export function watchedText(date?: string): string {
  if (!date) return 'Inte sedd';
  const days = Math.round((new Date(new Date().toISOString().slice(0, 10)).getTime() - new Date(date).getTime()) / 86400000);
  if (days <= 0) return 'Sedd i dag';
  if (days === 1) return 'Sedd i går';
  if (days === 2) return 'Sedd i förrgår';
  return `Sedd för ${days} dagar sedan`;
}

export const formatDuration = (seconds: number) => {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
};

/**
 * Listan med berättelser. Används både för Berättelser (titta) och Tecken för tecken (öva block för block).
 */
export function StoriesPage({ exercise = false }: { exercise?: boolean }) {
  const stories = useStories();
  const progress = useStore((s) => s.words);
  const watched = useStore((s) => s.storiesWatched);
  const addToLearning = useStore((s) => s.addToLearning);
  const signers = useStore((s) => s.storyView.signers);
  const updateStoryView = useStore((s) => s.updateStoryView);
  // Standard: högst andel ord du kan först, och vid lika andel den kortaste först
  const [sort, setSort] = useState<{ key: SortKey; asc: boolean }>({ key: 'learned', asc: true });
  const [adding, setAdding] = useState<Story | null>(null);

  const learnedShare = (s: Story) => (s.words.length ? s.words.filter((id) => progress[id]?.level === 2).length / s.words.length : 0);

  const counts = useMemo(() => {
    const all = stories.data ?? [];
    return { 1: all.filter((s) => s.signers === 1).length, 2: all.filter((s) => s.signers >= 2).length, 0: all.length };
  }, [stories.data]);

  const sorted = useMemo(() => {
    const list = (stories.data ?? []).filter((s) => !signers || (signers === 1 ? s.signers === 1 : s.signers >= 2));
    const shorter = (a: Story, b: Story) => a.duration - b.duration;
    const share = new Map(list.map((s) => [s.id, Math.round(learnedShare(s) * 100)]));
    const byShare = (a: Story, b: Story) => share.get(b.id)! - share.get(a.id)!;
    const cmp: Record<SortKey, (a: Story, b: Story) => number> = {
      title: (a, b) => a.title.localeCompare(b.title, 'sv'),
      signers: (a, b) => a.signers - b.signers || shorter(a, b),
      watched: (a, b) => (watched[b.id] ?? '').localeCompare(watched[a.id] ?? ''),
      learned: (a, b) => byShare(a, b) || shorter(a, b),
      length: (a, b) => shorter(a, b) || byShare(a, b),
    };
    list.sort(cmp[sort.key]);
    return sort.asc ? list : list.reverse();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stories.data, sort, watched, progress, signers]);

  // Andel och senast sedd visar som standard högst/nyast först, alltså fallande
  const descending = sort.key === 'learned' || sort.key === 'watched' ? sort.asc : !sort.asc;

  const toAdd = adding ? adding.words.filter((id) => (progress[id]?.level ?? 0) === 0).length : 0;

  return (
    <main className="main">
      <PageHeader title={exercise ? 'Tecken för tecken' : 'Berättelser'} back="/" />
      {exercise ? (
        <p className="lead">
          Se en berättelse block för block. Under videon står tecknen i den ordning de tecknas, och några av dem fyller du i
          själv. Tryck på ett tecken för att se det igen. Sist i varje block får du den svenska översättningen.
        </p>
      ) : (
        <p className="lead">
          Berättelser och samtal från STS-korpus, med översättningen som rullar fram i takt med videon. Börja gärna med en
          tecknare. Tryck på Gissa i spelaren för att dölja översättningen och gissa vad som tecknas.
        </p>
      )}

      {stories.error ? (
        <LoadError message={stories.error} retry={stories.retry} />
      ) : !stories.data ? (
        <Spinner label="Laddar berättelser" />
      ) : (
        <>
          <div className="segmented story-filter" role="radiogroup" aria-label="Antal tecknare">
            {SIGNER_FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                role="radio"
                aria-checked={signers === f.value}
                className="segmented__option"
                onClick={() => updateStoryView({ signers: f.value })}
              >
                {f.icon && <Icon name={f.icon} size={18} />}
                {f.label}
                <span className="story-filter__count">{counts[f.value as 0 | 1 | 2]}</span>
              </button>
            ))}
          </div>

          <div className="tabs" role="group" aria-label="Sortera">
            {SORTS.map((s) => (
              <button
                key={s.id}
                type="button"
                className="tab"
                aria-pressed={sort.key === s.id}
                onClick={() => setSort((prev) => ({ key: s.id, asc: prev.key === s.id ? !prev.asc : true }))}
              >
                {s.label}
                {sort.key === s.id && <span aria-label={descending ? 'fallande' : 'stigande'}>{descending ? '↓' : '↑'}</span>}
              </button>
            ))}
          </div>

          <ul className="rows">
            {sorted.map((story) => {
              const share = Math.round(learnedShare(story) * 100);
              return (
                <li key={story.id} className="story-row">
                  <Link to={`${exercise ? '/tecken' : '/berattelser'}/${story.id}`} className="row story-row__link">
                    <span
                      className={`story-row__signers${story.signers === 1 ? ' is-one' : ''}`}
                      role="img"
                      aria-label={story.signers === 1 ? 'En tecknare' : `${story.signers} tecknare`}
                      title={story.signers === 1 ? 'En tecknare' : `${story.signers} tecknare`}
                    >
                      <Icon name={story.signers === 1 ? 'person' : 'people'} size={20} />
                    </span>
                    <span className="row__text">
                      <span className="row__title">{story.title}</span>
                      <span className="row__detail">
                        {formatDuration(story.duration)} min. {watchedText(watched[story.id])}.
                      </span>
                    </span>
                    <span className="story-row__share" title="Andel ord i berättelsen som du har lärt dig">
                      <strong>{share} %</strong>
                      <span>ord du kan</span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Lägg till orden från ${story.title} i Lär mig`}
                    onClick={() => setAdding(story)}
                  >
                    <Icon name="plus" />
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}

      <Confirm
        open={!!adding}
        title="Lägg till ord från berättelsen"
        confirmLabel={toAdd ? `Lägg till ${toAdd} ord` : 'OK'}
        onCancel={() => setAdding(null)}
        onConfirm={() => {
          if (adding && toAdd) {
            const added = addToLearning(adding.words);
            toast(`${added} ord från ${adding.title} lades till`);
          }
          setAdding(null);
        }}
      >
        {toAdd ? (
          <p>
            {toAdd} av de {adding?.words.length} orden i ”{adding?.title}” är inte tillagda än. Vill du lägga dem i Lär mig?
          </p>
        ) : (
          <p>Alla ord i ”{adding?.title}” finns redan i Lär mig eller Kan.</p>
        )}
      </Confirm>
      <Attribution source="korpus" />
    </main>
  );
}
