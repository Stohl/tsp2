import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { useStore, type CustomList, type ListStats } from '../../state/store';
import { normalize } from '../../lib/search';
import { Attribution, EmptyState, PageHeader } from '../../components/ui';
import { Icon } from '../../components/Icon';

type Sort = 'practiced' | 'created' | 'name';
const SHOW = 10;

export function timeAgo(iso?: string): string {
  if (!iso) return 'Inte tränad än';
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);
  if (days <= 0) return 'Tränad i dag';
  if (days === 1) return 'Tränad i går';
  if (days < 7) return `Tränad för ${days} dagar sedan`;
  if (days < 30) return `Tränad för ${Math.floor(days / 7)} ${days < 14 ? 'vecka' : 'veckor'} sedan`;
  if (days < 365) return `Tränad för ${Math.floor(days / 30)} ${days < 60 ? 'månad' : 'månader'} sedan`;
  return `Tränad för ${Math.floor(days / 365)} år sedan`;
}

const statsText = (stats?: ListStats) =>
  stats ? `${timeAgo(stats.lastPracticed)}, ${stats.lastCorrect} av ${stats.lastTotal} rätt senast` : timeAgo();

export function PlayroomPage() {
  const lib = useLibrary();
  const navigate = useNavigate();
  const customLists = useStore((s) => s.customLists);
  const listStats = useStore((s) => s.listStats);
  const [selected, setSelected] = useState<string[]>([]);
  const [sort, setSort] = useState<Sort>('practiced');
  const [showAll, setShowAll] = useState(false);
  const [appOpen, setAppOpen] = useState(false);
  const [filter, setFilter] = useState('');

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const sortedCustom = useMemo(() => {
    const list = [...customLists];
    if (sort === 'name') list.sort((a, b) => a.name.localeCompare(b.name, 'sv'));
    else if (sort === 'created') list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    else list.sort((a, b) => (listStats[b.id]?.lastPracticed ?? '').localeCompare(listStats[a.id]?.lastPracticed ?? ''));
    return list;
  }, [customLists, listStats, sort]);

  const f = normalize(filter);
  const appLists = f
    ? lib.lists.filter((l) => l.name.toLocaleLowerCase('sv').includes(f) || l.description.toLocaleLowerCase('sv').includes(f))
    : lib.lists;

  const wordsFor = (id: string) => lib.listById.get(id)?.wordIds ?? customLists.find((l) => l.id === id)?.wordIds ?? [];
  const selectedWords = new Set(selected.flatMap(wordsFor)).size;
  const start = (mode: 'teckna' | 'se') => navigate(`/ova/${mode}?listor=${selected.map(encodeURIComponent).join(',')}`);

  return (
    <main className={`main${selected.length ? ' has-tray' : ''}`}>
      <PageHeader title="Lekrummet" back="/" />
      <p className="lead">
        Gör egna ordlistor och öva på alla ord i en eller flera listor på en gång. Välj listorna nedan och starta en övning.
      </p>
      <Link to="/lekrummet/ny" className="btn">
        <Icon name="plus" size={18} /> Skapa ordlista
      </Link>

      <section className="section">
        <div className="section__head">
          <h2 className="section__title">Mina ordlistor</h2>
          {customLists.length > 1 && (
            <div className="tabs tabs--sub" role="group" aria-label="Sortera">
              {(
                [
                  ['practiced', 'Tränad'],
                  ['created', 'Skapad'],
                  ['name', 'A–Ö'],
                ] as const
              ).map(([id, label]) => (
                <button key={id} type="button" className="tab" aria-pressed={sort === id} onClick={() => setSort(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        {customLists.length === 0 ? (
          <EmptyState title="Inga egna ordlistor än">
            <p>Skapa en lista med ord du vill öva på, eller öppna en lista som någon delat med dig.</p>
          </EmptyState>
        ) : (
          <>
            <ul className="rows">
              {(showAll ? sortedCustom : sortedCustom.slice(0, SHOW)).map((list) => (
                <CustomRow key={list.id} list={list} stats={listStats[list.id]} checked={selected.includes(list.id)} onToggle={() => toggle(list.id)} />
              ))}
            </ul>
            {customLists.length > SHOW && (
              <button type="button" className="btn btn--quiet btn--block more" onClick={() => setShowAll(!showAll)}>
                {showAll ? 'Visa färre' : `Visa alla ${customLists.length}`}
              </button>
            )}
          </>
        )}
      </section>

      <section className="section">
        <button type="button" className="section__toggle" aria-expanded={appOpen} onClick={() => setAppOpen(!appOpen)}>
          <h2 className="section__title">Appens ordlistor</h2>
          <span className="muted">{lib.lists.length}</span>
          <Icon name="chevronDown" className="section__chevron" />
        </button>
        {appOpen && (
          <>
            <div className="search">
              <Icon name="search" />
              <input className="input" type="search" placeholder="Sök ordlistor" aria-label="Sök ordlistor" value={filter} onChange={(e) => setFilter(e.target.value)} />
            </div>
            <ul className="rows app-lists">
              {appLists.map((list) => (
                <li key={list.id}>
                  <label className="row">
                    <input type="checkbox" className="checkbox" checked={selected.includes(list.id)} onChange={() => toggle(list.id)} />
                    <span className="row__text">
                      <span className="row__title">{list.name}</span>
                      <span className="row__detail">
                        {list.wordIds.length} ord{listStats[list.id] ? `. ${statsText(listStats[list.id])}` : ''}
                      </span>
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      {selected.length > 0 && (
        <div className="tray" role="region" aria-label="Starta övning">
          <p className="tray__text">
            <strong>{selectedWords} ord</strong> från {selected.length === 1 ? 'en lista' : `${selected.length} listor`}
          </p>
          <div className="tray__actions">
            <button type="button" className="btn" onClick={() => start('teckna')}>
              Teckna själv
            </button>
            <button type="button" className="btn btn--quiet" onClick={() => start('se')}>
              Se tecknet
            </button>
          </div>
        </div>
      )}
      <Attribution />
    </main>
  );
}

function CustomRow({ list, stats, checked, onToggle }: { list: CustomList; stats?: ListStats; checked: boolean; onToggle: () => void }) {
  return (
    <li className="custom-row">
      <label className="row">
        <input type="checkbox" className="checkbox" checked={checked} onChange={onToggle} />
        <span className="row__text">
          <span className="row__title">{list.name}</span>
          <span className="row__detail">
            {list.wordIds.length} ord. {statsText(stats)}.
          </span>
        </span>
      </label>
      <Link to={`/lekrummet/${list.id}`} className="icon-btn" aria-label={`Redigera ${list.name}`}>
        <Icon name="edit" size={20} />
      </Link>
    </li>
  );
}
