import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import type { Word } from '../../data/types';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { EmptyState, PageHeader } from '../../components/ui';
import { WordRows } from '../lists/ListsPage';

/** Öppnas från en delad länk: #/delad?namn=...&ord=1,2,3 */
export function SharedListPage() {
  const lib = useLibrary();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const save = useStore((s) => s.saveCustomList);
  const name = (params.get('namn') ?? '').trim() || 'Delad ordlista';
  const words = (params.get('ord') ?? '')
    .split(',')
    .map((id) => lib.byId.get(id.trim()))
    .filter((w): w is Word => !!w);

  if (words.length === 0) {
    return (
      <main className="main">
        <PageHeader title="Delad ordlista" back="/lekrummet" />
        <EmptyState title="Länken innehåller inga ord">
          <p>Be den som delade listan att skicka länken igen.</p>
        </EmptyState>
      </main>
    );
  }

  return (
    <main className="main">
      <PageHeader title={name} back="/lekrummet" />
      <p className="lead">
        Någon har delat en ordlista med {words.length} ord med dig. Spara den i Lekrummet för att öva på den.
      </p>
      <div className="actions shared__actions">
        <button
          type="button"
          className="btn btn--big"
          onClick={() => {
            save({ name, description: 'Delad ordlista', wordIds: words.map((w) => w.id) });
            toast(`”${name}” är sparad i Lekrummet`);
            navigate('/lekrummet', { replace: true });
          }}
        >
          Spara i Lekrummet
        </button>
        <button type="button" className="btn btn--big btn--quiet" onClick={() => navigate('/lekrummet', { replace: true })}>
          Avbryt
        </button>
      </div>
      <WordRows words={words} />
    </main>
  );
}
