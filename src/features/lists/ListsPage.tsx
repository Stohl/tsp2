import { useMemo, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { withVariantsNotKnown } from '../../data/load';
import { DIFFICULTIES, TRACKS, trackOf, type Difficulty, type Track, type Word, type WordList } from '../../data/types';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { listStatus } from '../../lib/overview';
import { compareWords } from '../../lib/search';
import { learningQueue } from '../../lib/session';
import { MAX_POINTS, type Level, type WordProgress } from '../../lib/learning';
import { Attribution, EmptyState, PageHeader, StatusTag } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useWordSheet } from '../word/WordSheet';

const TABS = [
  { id: undefined, path: '/listor', label: 'Ordlistor' },
  { id: 'att-lara', path: '/listor/att-lara', label: 'Lär mig' },
  { id: 'larda', path: '/listor/larda', label: 'Kan' },
] as const;

export function ListsPage() {
  const { tab } = useParams();
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  if (tab && !TABS.some((t) => t.id === tab)) return <Navigate to="/listor" replace />;

  const counts = { 'att-lara': 0, larda: 0 };
  for (const [id, p] of Object.entries(progress)) {
    if (!lib.byId.has(id)) continue;
    if (p.level === 1) counts['att-lara']++;
    if (p.level === 2) counts.larda++;
  }

  return (
    <main className="main">
      <PageHeader title="Ordlistor" />
      <nav className="tabs" aria-label="Visa">
        {TABS.map((t) => (
          <Link key={t.path} to={t.path} className="tab" aria-current={t.id === tab ? 'page' : undefined} replace>
            {t.label}
            {t.id && <span className="tab__count">{counts[t.id]}</span>}
          </Link>
        ))}
      </nav>
      {tab === 'att-lara' ? <LearningTab /> : tab === 'larda' ? <LearnedTab /> : <ListsTab />}
      <Attribution />
    </main>
  );
}

// ------------------------------------------------------------------ Ordlistor

let rememberedDifficulty: Difficulty = 'nyborjare';
/** Vilken del man tittar på. Börjar på den del man följer (Inställningar), men att bläddra ändrar inte inställningen. */
let rememberedTrack: Track | null = null;

function ListsTab() {
  const lib = useLibrary();
  const followed = useStore((s) => s.settings.track);
  const [track, setTrack] = useState<Track>(rememberedTrack ?? followed);
  const [difficulty, setDifficulty] = useState<Difficulty>(rememberedDifficulty);
  const [open, setOpen] = useState<string | null>(null);
  const lists = lib.lists.filter((l) => (track === 'barn' ? trackOf(l) === 'barn' : l.difficulty === difficulty));
  const info = DIFFICULTIES.find((d) => d.id === difficulty)!;

  return (
    <>
      <div className="segmented segmented--2 lists__track" role="radiogroup" aria-label="Del">
        {TRACKS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={t.id === track}
            className="segmented__option"
            onClick={() => {
              rememberedTrack = t.id;
              setTrack(t.id);
              setOpen(null);
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
      {track === 'barn' ? (
        <p className="muted small lists__intro">
          Tecken som stöd (TAKK) för föräldrar och små barn. Börja uppifrån: de första listorna är de som används mest i vardagen.
          Tecknen är desamma som i teckenspråk, så de räknas med där också.
        </p>
      ) : (
        <>
          <div className="tabs tabs--sub" role="group" aria-label="Nivå">
            {DIFFICULTIES.map((d) => (
              <button
                key={d.id}
                type="button"
                className="tab"
                aria-pressed={d.id === difficulty}
                onClick={() => {
                  rememberedDifficulty = d.id;
                  setDifficulty(d.id);
                  setOpen(null);
                }}
              >
                {d.label}
              </button>
            ))}
          </div>
          <p className="muted small lists__intro">
            {info.description}. Öppna en ordlista för att se orden och markera alla på en gång.
          </p>
        </>
      )}
      <ul className="rows">
        {lists.map((list) => (
          <li key={list.id}>
            <ListRow list={list} open={open === list.id} onToggle={() => setOpen(open === list.id ? null : list.id)} />
          </li>
        ))}
      </ul>
    </>
  );
}

type Bulk = 'known' | 'repeat' | 'learn' | 'wait';
const BULK: { id: Bulk; label: string; level: Level; points?: number; done: string }[] = [
  { id: 'known', label: 'Kan dessa', level: 2, points: MAX_POINTS, done: 'flyttades till Kan' },
  { id: 'repeat', label: 'Behöver repetera', level: 1, points: 3, done: 'ska repeteras' },
  { id: 'learn', label: 'Vill lära mig', level: 1, points: 0, done: 'lades i Lär mig' },
  { id: 'wait', label: 'Vänta', level: 0, done: 'lades åt sidan. Listan föreslås inte på startsidan' },
];

/**
 * Vilken av knapparna som stämmer med hur listan är markerad just nu. Vänta är ett eget val som sparas
 * (listan föreslås då inte på startsidan). En lista man inte har rört har inget val markerat.
 */
function activeBulk(list: WordList, progress: Record<string, WordProgress>, waiting: boolean): Bulk | null {
  if (waiting) return 'wait';
  const s = listStatus(list, progress);
  if (s.total > 0 && s.learned === s.total) return 'known';
  if (s.total > 0 && s.learning === s.total && list.wordIds.every((id) => (progress[id]?.points ?? 0) > 1)) return 'repeat';
  if (s.learning > 0 || s.learned > 0) return 'learn';
  return null;
}

function ListRow({ list, open, onToggle }: { list: WordList; open: boolean; onToggle: () => void }) {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const setLevel = useStore((s) => s.setLevel);
  const waiting = useStore((s) => s.waitingLists.includes(list.id));
  const setListWaiting = useStore((s) => s.setListWaiting);
  const openWord = useWordSheet();
  const status = listStatus(list, progress);
  const complete = status.total > 0 && status.learned === status.total;
  const panelId = `list-${list.id}`;

  return (
    <div className={`list-row${open ? ' is-open' : ''}`}>
      <button type="button" className="row list-row__head" aria-expanded={open} aria-controls={panelId} onClick={onToggle}>
        <span className="row__text">
          <span className="row__title">{shortListName(list.name)}</span>
          <span className="row__detail">
            {status.learned} av {status.total} kan du{status.learning ? `, ${status.learning} i Lär mig` : ''}
            {waiting && ', väntar'}
          </span>
          <ProgressBar learned={status.learned} learning={status.learning} total={status.total} />
        </span>
        {complete && (
          <span className="list-row__done" aria-label="Du kan alla ord">
            <Icon name="check" size={18} />
          </span>
        )}
        <Icon name="chevronDown" className="list-row__chevron" />
      </button>

      {open && (
        <div id={panelId} className="list-row__panel">
          {list.description && <p className="muted small">{list.description}</p>}
          <ul className="word-cloud">
            {[...list.wordIds]
              .map((id) => lib.byId.get(id)!)
              .sort(compareWords)
              .map((w) => (
                <li key={w.id}>
                  <button type="button" className={`word-pill word-pill--${progress[w.id]?.level ?? 0}`} onClick={() => openWord(w.id)}>
                    {w.word}
                    {w.description && <span className="word-pill__desc">{w.description}</span>}
                  </button>
                </li>
              ))}
          </ul>
          <p className="list-row__label">Markera alla ord i listan som</p>
          <div className="bulk" role="radiogroup" aria-label="Markera alla ord">
            {BULK.map((b) => (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={activeBulk(list, progress, waiting) === b.id}
                className={`bulk__option bulk__option--${b.id}`}
                onClick={() => {
                  // Kan: ordens varianter följer med
                  setLevel(b.level === 2 ? withVariantsNotKnown(lib, list.wordIds, progress) : list.wordIds, b.level, b.points);
                  setListWaiting(list.id, b.id === 'wait');
                  toast(`${list.wordIds.length} ord ${b.done}`);
                }}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** "Nivå 1 - Hur något är (6)" → "Hur något är (6)" (nivån syns redan i fliken). */
const shortListName = (name: string) => name.replace(/^(Nivå \d|Fortsättning) - /, '');

function ProgressBar({ learned, learning, total }: { learned: number; learning: number; total: number }) {
  if (!total) return null;
  return (
    <span className="progress" aria-hidden="true">
      <span className="progress__learned" style={{ width: `${(learned / total) * 100}%` }} />
      <span className="progress__learning" style={{ width: `${(learning / total) * 100}%` }} />
    </span>
  );
}

// ------------------------------------------------------------------ Lär mig och Kan

type LearningSort = 'queue' | 'points' | 'name';
const PAGE = 200;

function LearningTab() {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const [sort, setSort] = useState<LearningSort>('queue');
  const [limit, setLimit] = useState(PAGE);

  const words = useMemo(() => {
    const queue = learningQueue(lib, progress);
    if (sort === 'name') return [...queue].sort(compareWords);
    if (sort === 'points') return [...queue].sort((a, b) => (progress[b.id]?.points ?? 0) - (progress[a.id]?.points ?? 0));
    return queue;
  }, [lib, progress, sort]);

  if (words.length === 0) {
    return (
      <EmptyState
        title="Inga ord att lära dig just nu"
        action={
          <Link to="/listor" className="btn" replace>
            Välj ordlistor
          </Link>
        }
      >
        <p>Öppna en ordlista och välj Vill lära mig, eller lägg till ord från lexikonet.</p>
      </EmptyState>
    );
  }

  return (
    <>
      <div className="list-toolbar">
        <div className="tabs tabs--sub" role="group" aria-label="Sortera">
          {(
            [
              ['queue', 'I övningsordning'],
              ['points', 'Poäng'],
              ['name', 'A–Ö'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" className="tab" aria-pressed={sort === id} onClick={() => setSort(id)}>
              {label}
            </button>
          ))}
        </div>
        <Link to="/ova/teckna" className="btn btn--small">
          Öva nu
        </Link>
      </div>
      <WordRows words={words.slice(0, limit)} showPoints />
      {words.length > limit && <MoreButton left={words.length - limit} onClick={() => setLimit((l) => l + PAGE)} />}
    </>
  );
}

function LearnedTab() {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const [limit, setLimit] = useState(PAGE);
  const words = useMemo(() => lib.words.filter((w) => progress[w.id]?.level === 2).sort(compareWords), [lib, progress]);

  if (words.length === 0) {
    return (
      <EmptyState title="Inga ord i Kan än">
        <p>Ord hamnar här när du har svarat rätt på dem några gånger i övningarna, när du trycker på Jag kan det redan, eller när du väljer Kan dessa för en ordlista.</p>
      </EmptyState>
    );
  }
  return (
    <>
      <WordRows words={words.slice(0, limit)} />
      {words.length > limit && <MoreButton left={words.length - limit} onClick={() => setLimit((l) => l + PAGE)} />}
    </>
  );
}

function MoreButton({ left, onClick }: { left: number; onClick: () => void }) {
  return (
    <button type="button" className="btn btn--quiet btn--block more" onClick={onClick}>
      Visa fler ({left} kvar)
    </button>
  );
}

export function WordRows({ words, showPoints }: { words: Word[]; showPoints?: boolean }) {
  const progress = useStore((s) => s.words);
  const openWord = useWordSheet();
  return (
    <ul className="rows">
      {words.map((w) => {
        const p = progress[w.id];
        return (
          <li key={w.id}>
            <button type="button" className="row" onClick={() => openWord(w.id)}>
              <span className="row__text">
                <span className="row__title row__title--gloss">{w.word}</span>
                {(w.description || (showPoints && p)) && (
                  <span className="row__detail">
                    {w.description}
                    {w.description && showPoints && p ? '. ' : ''}
                    {showPoints && p ? practiceSummary(p) : ''}
                  </span>
                )}
              </span>
              {showPoints ? p && <Pips points={p.points} /> : <StatusTag level={p?.level ?? 0} />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function practiceSummary(p: WordProgress) {
  if (!p.last || (p.correct === 0 && p.incorrect === 0)) return 'Inte övat än';
  return `${p.correct} rätt, ${p.incorrect} fel, senast ${new Date(p.last).toLocaleDateString('sv-SE')}`;
}

export function Pips({ points }: { points: number }) {
  return (
    <span className="pips" role="img" aria-label={`${points} av ${MAX_POINTS} poäng`}>
      {Array.from({ length: MAX_POINTS }, (_, i) => (
        <span key={i} className={i < points ? 'is-on' : ''} />
      ))}
    </span>
  );
}
