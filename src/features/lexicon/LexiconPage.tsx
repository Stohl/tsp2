import { useDeferredValue, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { MIN_SEARCH_LENGTH, compareWords, normalize, searchWords } from '../../lib/search';
import { Attribution, Confirm, EmptyState, PageHeader, Sheet } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { WordRows } from '../lists/ListsPage';

const PAGE = 50;

export function LexiconPage() {
  const lib = useLibrary();
  const [params, setParams] = useSearchParams();
  const query = params.get('q') ?? '';
  const subject = params.has('kategori') ? Number(params.get('kategori')) : null;
  const deferredQuery = useDeferredValue(query);
  const [limit, setLimit] = useState(PAGE);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmAdd, setConfirmAdd] = useState(false);
  const progress = useStore((s) => s.words);
  const addToLearning = useStore((s) => s.addToLearning);

  const update = (patch: Record<string, string | null>) => {
    setLimit(PAGE);
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        for (const [k, v] of Object.entries(patch)) {
          if (v === null || v === '') next.delete(k);
          else next.set(k, v);
        }
        return next;
      },
      { replace: true },
    );
  };

  const results = useMemo(() => {
    if (normalize(deferredQuery).length >= MIN_SEARCH_LENGTH) {
      const hits = searchWords(lib.words, deferredQuery);
      return subject === null ? hits : hits.filter((w) => w.subjects.includes(subject));
    }
    if (subject !== null) return [...(lib.wordsBySubject.get(subject) ?? [])].sort(compareWords);
    return null;
  }, [lib, deferredQuery, subject]);

  // Bokstäverna läggs inte i Lär mig (de övas med handalfabetet under Bokstavering)
  const addable = results?.filter((w) => (progress[w.id]?.level ?? 0) === 0 && !lib.letterIds.has(w.id)) ?? [];
  const tooShort = query.trim().length > 0 && normalize(query).length < MIN_SEARCH_LENGTH;

  return (
    <main className="main">
      <PageHeader title="Lexikon" />

      <div className="search">
        <Icon name="search" />
        <input
          className="input"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Sök bland 19 000 tecken"
          aria-label="Sök ord"
          value={query}
          onChange={(e) => update({ q: e.target.value })}
        />
      </div>

      <div className="lexicon__filters">
        <button type="button" className="chip" onClick={() => setPickerOpen(true)}>
          <Icon name="lists" size={16} />
          {subject === null ? 'Välj kategori' : lib.subjects[subject]}
        </button>
        {subject !== null && (
          <button type="button" className="chip" onClick={() => update({ kategori: null })} aria-label="Ta bort kategorin">
            <Icon name="close" size={16} /> Alla kategorier
          </button>
        )}
      </div>

      {results === null ? (
        <EmptyState title={tooShort ? 'Skriv minst två bokstäver' : 'Sök efter ett ord'}>
          <p>Du kan också bläddra bland orden i en kategori, till exempel djur, mat eller sport.</p>
        </EmptyState>
      ) : results.length === 0 ? (
        <EmptyState title="Inga träffar">
          <p>Inget ord innehåller ”{query}”. Prova en annan stavning eller ett kortare ord.</p>
        </EmptyState>
      ) : (
        <>
          <div className="list-toolbar">
            <p className="muted small" aria-live="polite">
              {results.length === 1 ? 'Ett ord' : `${results.length} ord`}
            </p>
            {addable.length > 0 && (
              <button type="button" className="btn btn--small btn--quiet" onClick={() => setConfirmAdd(true)}>
                <Icon name="plus" size={16} /> Lägg alla i Lär mig
              </button>
            )}
          </div>
          <WordRows words={results.slice(0, limit)} />
          {results.length > limit && (
            <button type="button" className="btn btn--quiet btn--block more" onClick={() => setLimit((l) => l + PAGE)}>
              Visa fler ({results.length - limit} kvar)
            </button>
          )}
        </>
      )}

      <SubjectPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onPick={(s) => {
          update({ kategori: String(s) });
          setPickerOpen(false);
        }}
      />

      <Confirm
        open={confirmAdd}
        title="Lägg till i Lär mig"
        confirmLabel={`Lägg till ${addable.length} ord`}
        onCancel={() => setConfirmAdd(false)}
        onConfirm={() => {
          const added = addToLearning(addable.map((w) => w.id));
          toast(`${added} ord lades till i Lär mig`);
          setConfirmAdd(false);
        }}
      >
        <p>
          {addable.length} av {results?.length} ord i träfflistan är inte tillagda än. De läggs i Lär mig. Ord som redan finns där
          eller i Kan påverkas inte.
        </p>
      </Confirm>
      <Attribution />
    </main>
  );
}

function SubjectPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (subject: number) => void }) {
  const lib = useLibrary();
  const [filter, setFilter] = useState('');
  const subjects = useMemo(
    () =>
      lib.subjects
        .map((name, index) => ({ name, index, count: lib.wordsBySubject.get(index)?.length ?? 0 }))
        .sort((a, b) => a.name.localeCompare(b.name, 'sv')),
    [lib],
  );
  const f = normalize(filter);
  const shown = f ? subjects.filter((s) => s.name.toLocaleLowerCase('sv').includes(f)) : subjects;

  return (
    <Sheet open={open} onClose={onClose} title="Kategorier">
      <div className="search sheet__search">
        <Icon name="search" />
        <input className="input" type="search" placeholder="Filtrera kategorier" aria-label="Filtrera kategorier" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <ul className="rows">
        {shown.slice(0, 150).map((s) => (
          <li key={s.index}>
            <button type="button" className="row" onClick={() => onPick(s.index)}>
              <span className="row__text">
                <span className="row__title">{s.name}</span>
              </span>
              <span className="row__meta">{s.count}</span>
            </button>
          </li>
        ))}
      </ul>
      {shown.length > 150 && <p className="muted small more">Skriv för att se fler av de {shown.length} kategorierna.</p>}
    </Sheet>
  );
}
