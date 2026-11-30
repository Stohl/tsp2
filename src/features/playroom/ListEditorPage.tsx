import { useMemo, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { useStore, type CustomList } from '../../state/store';
import { toast } from '../../state/toast';
import { MIN_SEARCH_LENGTH, normalize, searchWords } from '../../lib/search';
import { Confirm, PageHeader } from '../../components/ui';
import { Icon } from '../../components/Icon';

export function shareUrl(list: Pick<CustomList, 'name' | 'wordIds'>) {
  const params = new URLSearchParams({ namn: list.name, ord: list.wordIds.join(',') });
  return `${window.location.origin}${window.location.pathname}#/delad?${params}`;
}

export async function shareList(list: Pick<CustomList, 'name' | 'wordIds'>) {
  const url = shareUrl(list);
  try {
    if (navigator.share) {
      await navigator.share({ title: list.name, text: `Ordlista i TSP Skolan: ${list.name}`, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    toast('Länken är kopierad');
  } catch (e) {
    if ((e as Error).name !== 'AbortError') toast('Länken gick inte att kopiera');
  }
}

export function ListEditorPage() {
  const { id } = useParams();
  const existing = useStore((s) => (id ? s.customLists.find((l) => l.id === id) : undefined));
  if (id && !existing) return <Navigate to="/lekrummet" replace />;
  return <Editor key={id ?? 'ny'} existing={existing} />;
}

function Editor({ existing }: { existing?: CustomList }) {
  const lib = useLibrary();
  const navigate = useNavigate();
  const save = useStore((s) => s.saveCustomList);
  const remove = useStore((s) => s.deleteCustomList);
  const [name, setName] = useState(existing?.name ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [wordIds, setWordIds] = useState<string[]>(existing?.wordIds ?? []);
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [triedSave, setTriedSave] = useState(false);

  const selected = new Set(wordIds);
  const q = normalize(query);
  // Bokstäverna övas med handalfabetet under Bokstavering, inte i egna listor
  const wordHits = useMemo(
    () => (q.length >= MIN_SEARCH_LENGTH ? searchWords(lib.words, q).filter((w) => !lib.letterIds.has(w.id)).slice(0, 12) : []),
    [lib, q],
  );
  const listHits = q.length >= MIN_SEARCH_LENGTH ? lib.lists.filter((l) => l.name.toLocaleLowerCase('sv').includes(q)).slice(0, 5) : [];

  const toggle = (wid: string) => setWordIds((ids) => (ids.includes(wid) ? ids.filter((x) => x !== wid) : [...ids, wid]));
  const addAll = (ids: string[]) => setWordIds((cur) => [...new Set([...cur, ...ids])]);
  const valid = name.trim().length > 0 && wordIds.length > 0;

  const onSave = () => {
    setTriedSave(true);
    if (!valid) return;
    save({ id: existing?.id, name, description, wordIds });
    toast(existing ? 'Ordlistan är sparad' : 'Ordlistan är skapad');
    navigate('/lekrummet');
  };

  return (
    <main className="main">
      <PageHeader title={existing ? 'Redigera ordlista' : 'Ny ordlista'} back="/lekrummet">
        {existing && (
          <>
            <button type="button" className="icon-btn" aria-label="Dela ordlistan" onClick={() => shareList(existing)}>
              <Icon name="share" />
            </button>
            <button type="button" className="icon-btn" aria-label="Ta bort ordlistan" onClick={() => setConfirmDelete(true)}>
              <Icon name="trash" />
            </button>
          </>
        )}
      </PageHeader>

      <label className="field">
        <span className="field__label">Namn</span>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Till exempel Jobbet" />
      </label>
      <label className="field">
        <span className="field__label">Beskrivning (om du vill)</span>
        <input className="input" value={description} onChange={(e) => setDescription(e.target.value)} />
      </label>

      <section className="section">
        <h2 className="section__title">Ord i listan ({wordIds.length})</h2>
        {wordIds.length === 0 ? (
          <p className="muted">Sök efter ord eller ordlistor nedan och lägg till dem.</p>
        ) : (
          <ul className="chips">
            {wordIds.map((wid) => {
              const w = lib.byId.get(wid);
              if (!w) return null;
              return (
                <li key={wid}>
                  <button type="button" className="chip chip--removable" onClick={() => toggle(wid)} aria-label={`Ta bort ${w.word}`}>
                    {w.word}
                    {w.description && <span className="muted"> ({w.description})</span>}
                    <Icon name="close" size={14} />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="section">
        <h2 className="section__title">Lägg till</h2>
        <div className="search">
          <Icon name="search" />
          <input className="input" type="search" placeholder="Sök ord eller ordlistor" aria-label="Sök ord eller ordlistor" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {(listHits.length > 0 || wordHits.length > 0) && (
          <ul className="rows editor__hits">
            {listHits.map((l) => (
              <li key={l.id} className="row">
                <span className="row__text">
                  <span className="row__title">{l.name}</span>
                  <span className="row__detail">Ordlista, {l.wordIds.length} ord</span>
                </span>
                <button type="button" className="btn btn--small btn--quiet" onClick={() => addAll(l.wordIds)}>
                  Lägg till alla
                </button>
              </li>
            ))}
            {wordHits.map((w) => (
              <li key={w.id}>
                <label className="row">
                  <input type="checkbox" className="checkbox" checked={selected.has(w.id)} onChange={() => toggle(w.id)} />
                  <span className="row__text">
                    <span className="row__title row__title--gloss">{w.word}</span>
                    {w.description && <span className="row__detail">{w.description}</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="editor__save">
        {triedSave && !valid && <p className="form-error">Ge listan ett namn och lägg till minst ett ord.</p>}
        <button type="button" className="btn btn--big btn--block" onClick={onSave}>
          {existing ? 'Spara ändringar' : 'Skapa ordlistan'}
        </button>
      </div>

      <Confirm
        open={confirmDelete}
        title="Ta bort ordlistan?"
        danger
        confirmLabel="Ta bort"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          if (existing) remove(existing.id);
          toast('Ordlistan är borttagen');
          navigate('/lekrummet', { replace: true });
        }}
      >
        <p>”{existing?.name}” tas bort från Lekrummet. Orden finns kvar i dina andra listor och i lexikonet.</p>
      </Confirm>
    </main>
  );
}
