import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLibrary, usePhrases } from '../../data/hooks';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { learningQueue, oldestLearned, REVIEW_MIN } from '../../lib/session';
import { isDue } from '../../lib/learning';
import { completedLists, countLevels, nextLists, SUGGEST_BELOW } from '../../lib/overview';
import { availablePhrases } from '../../lib/sentences';
import { lastSevenDays, WEEKLY_NEW_GOAL } from '../../lib/activity';
import { SPELLING_RANGES, SPELLING_SPEEDS } from '../../lib/spelling';
import { Attribution, NavRow } from '../../components/ui';
import { BrandMark } from '../../components/BrandMark';

/** Rubrik, text och ord för ett av lägena Lär nytt och Repetera. Det dolda läget tar plats men syns inte. */
function HeroPanel({
  active,
  titleId,
  title,
  text,
  words,
  to,
  label,
}: {
  active: boolean;
  titleId?: string;
  title: string;
  text: string;
  words: { id: string; word: string }[];
  to: string;
  label: string;
}) {
  return (
    <div className={`hero__panel${active ? '' : ' is-hidden'}`} aria-hidden={!active || undefined}>
      <h1 id={titleId} className="hero__title">
        {title}
      </h1>
      <p className="hero__text">{text}</p>
      {words.length > 0 && (
        <Link to={to} className="hero__queue" aria-label={label} tabIndex={active ? undefined : -1}>
          {words.map((w) => (
            <span key={w.id} className="hero__gloss">
              {w.word}
            </span>
          ))}
        </Link>
      )}
    </div>
  );
}

/** Förslaget om nya ordlistor visas en gång per besök om man tackar nej. */
let suggestionDismissed = false;

export function HomePage() {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const { learning, learned } = countLevels(lib, progress);
  const queue = useMemo(() => learningQueue(lib, progress).slice(0, 12), [lib, progress]);
  const hasWords = learning + learned > 0;
  const system = useStore((s) => s.settings.system);
  const spaced = system === 'spaced';
  const due = spaced ? Object.values(progress).filter((p) => isDue(p)).length : 0;
  // Veckomålet: 40 nya tecken på sju dagar (20 med Tecken med barn). Därefter föreslås Repetera.
  const weeklyGoal = useStore((s) => s.settings.weeklyGoal);
  const track = useStore((s) => s.settings.track);
  const goal = WEEKLY_NEW_GOAL[track];
  const activity = useStore((s) => s.activity);
  const week = useMemo(() => lastSevenDays(activity, new Date()), [activity]);
  const goalReached = weeklyGoal && week.newWords >= goal;
  // Lär nytt / Repetera. Börjar på Lär nytt, eller på Repetera när veckomålet är nått.
  const canReview = learned >= REVIEW_MIN && learning > 0;
  const [reviewChosen, setReviewChosen] = useState<boolean | null>(null);
  const review = canReview && (reviewChosen ?? goalReached);
  const reviewPreview = useMemo(
    () => (canReview ? oldestLearned(lib, progress, system).slice(0, 12) : []),
    [canReview, lib, progress, system],
  );
  const practiceLink = (mode: 'teckna' | 'se') => `/ova/${mode}${review ? '?repetera' : ''}`;

  return (
    <main className="main main--wide home">
      <header className="home__top">
        <BrandMark className="brand-mark home__mark" />
        <span className="home__name">TSP Skolan</span>
      </header>

      <div className="home__grid">
        <section className="hero" aria-labelledby="hero-title">
          {hasWords ? (
            <>
              {canReview && (
                <div className="segmented hero__mode" role="radiogroup" aria-label="Vad vill du öva på?">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!review}
                    className="segmented__option"
                    onClick={() => setReviewChosen(false)}
                  >
                    Lär nytt
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={review}
                    className="segmented__option"
                    onClick={() => setReviewChosen(true)}
                  >
                    Repetera
                  </button>
                </div>
              )}
              {/* Båda lägena ligger på samma plats så att rutan inte ändrar storlek när man växlar */}
              <div className="hero__panels">
                <HeroPanel
                  active={!review}
                  titleId={!review ? 'hero-title' : undefined}
                  title={learning > 0 ? `${learning} ord att lära dig` : 'Dags att repetera'}
                  text={`${learned > 0 ? `Du har lärt dig ${learned} ord${spaced ? `, ${due} väntar på repetition` : ''}. ` : ''}${
                    learning > 0 ? 'Nästa på tur:' : 'Du kan alla ord du valt. Lägg till fler ordlistor eller repetera.'
                  }`}
                  words={queue}
                  to="/listor/att-lara"
                  label="Visa alla ord i Lär mig"
                />
                {canReview && (
                  <HeroPanel
                    active={review}
                    titleId={review ? 'hero-title' : undefined}
                    title="Repetera det du kan"
                    text={`Tio av dina ${learned} ord. ${spaced ? 'De som väntar på repetition' : 'De du inte övat på längst'} kommer först:`}
                    words={reviewPreview}
                    to="/listor/larda"
                    label="Visa alla ord i Kan"
                  />
                )}
              </div>
              {goalReached && (
                <p className="hero__notice">
                  Du har nått veckomålet med {week.newWords} nya tecken.{' '}
                  {canReview || learning === 0 ? 'Dags att repetera.' : 'Fortsätt med tecknen du redan har börjat på.'}
                </p>
              )}
              <div className="hero__actions">
                <Link to={practiceLink('teckna')} className="btn btn--lemon btn--big">
                  Teckna själv
                </Link>
                <Link to={practiceLink('se')} className="btn btn--white btn--big">
                  Se tecknet
                </Link>
              </div>
              {weeklyGoal && <WeekLine newWords={week.newWords} repetitions={week.repetitions} goal={goal} />}
            </>
          ) : (
            <>
              <h1 id="hero-title" className="hero__title">
                Välj ord att börja med
              </h1>
              <p className="hero__text">Lägg till en ordlista så kan du börja öva med Teckna själv och Se tecknet.</p>
              <div className="hero__actions">
                <Link to="/listor" className="btn btn--lemon btn--big">
                  Välj ordlistor
                </Link>
              </div>
            </>
          )}
        </section>

        <div className="home__side">
          {/* Inga nya ordlistor föreslås när veckomålet för nya tecken är nått */}
          {!goalReached && <ListSuggestion learning={learning} learned={learned} />}

          <section className="section home__more" aria-labelledby="more-title">
            <h2 id="more-title" className="section__title">
              Fler sätt att öva
            </h2>
            <div className="rows">
              <NavRow to="/bokstavering" icon="spell" title="Bokstavering" detail="Känn igen bokstaverade ord i olika hastighet" />
              <NavRow to="/meningar" icon="chat" title="Meningar" detail="Meningar där du kan alla ord" />
              <NavRow to="/berattelser" icon="film" title="Berättelser" detail="Riktiga samtal och berättelser med glosor" />
              <NavRow to="/tecken" icon="people" title="Tecken för tecken" detail="Fyll i tecknen i berättelser, block för block" />
              <NavRow to="/lekrummet" icon="tools" title="Lekrummet" detail="Egna ordlistor och stora övningar" />
            </div>
          </section>
        </div>
      </div>

      <Overview learned={learned} />

      <p className="home__links">
        <Link to="/valkommen">Om TSP Skolan</Link>
        <Link to="/hjalp">Hjälp</Link>
      </p>
      <Attribution />
    </main>
  );
}

/** Veckomålet (nya tecken senaste sju dagarna) och antal repetitioner. */
function WeekLine({ newWords, repetitions, goal }: { newWords: number; repetitions: number; goal: number }) {
  return (
    <div className="hero__week">
      <p className="hero__week-text">
        {newWords >= goal ? (
          <>
            Veckomålet nått: <strong>{newWords}</strong> nya tecken.
          </>
        ) : (
          <>
            Veckomål: <strong>{newWords}</strong> av {goal} nya tecken.
          </>
        )}{' '}
        <strong>{repetitions}</strong> {repetitions === 1 ? 'repetition' : 'repetitioner'} senaste 7 dagarna.
      </p>
      <span className="hero__week-meter" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (newWords / goal) * 100)}%` }} />
      </span>
    </div>
  );
}

function ListSuggestion({ learning, learned }: { learning: number; learned: number }) {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const ask = useStore((s) => s.settings.askForLists);
  const addToLearning = useStore((s) => s.addToLearning);
  const waiting = useStore((s) => s.waitingLists);
  const track = useStore((s) => s.settings.track);
  const updateSettings = useStore((s) => s.updateSettings);
  const [hidden, setHidden] = useState(suggestionDismissed);
  // Bara listor i den del man följer. Listor markerade med Vänta föreslås inte.
  const suggestions = useMemo(() => nextLists(lib, progress, 2, waiting, track), [lib, progress, waiting, track]);

  if (!ask || hidden || learning >= SUGGEST_BELOW) return null;

  const dismiss = () => {
    suggestionDismissed = true;
    setHidden(true);
  };

  // Tecken med barn är kort och tar slut: föreslå att fortsätta med Teckenspråk
  if (suggestions.length === 0) {
    if (track !== 'barn') return null;
    const switchTrack = () => {
      updateSettings({ track: 'teckensprak' });
      toast('Startsidan föreslår nu ordlistor för Teckenspråk');
    };
    return (
      <section className="suggestion" aria-labelledby="suggestion-title">
        <h2 id="suggestion-title" className="suggestion__title">
          Alla listor för barn är tillagda
        </h2>
        <p>Vill du fortsätta lära dig teckenspråk? Tecknen du redan kan räknas med där också.</p>
        <div className="actions">
          <button type="button" className="btn" onClick={switchTrack}>
            Fortsätt med teckenspråk
          </button>
          <button type="button" className="btn btn--quiet" onClick={dismiss}>
            Inte nu
          </button>
        </div>
      </section>
    );
  }

  const names = suggestions.map((l) => l.name);
  const add = () => {
    const added = addToLearning(suggestions.flatMap((l) => l.wordIds));
    toast(`${added} ord lades till i Lär mig`);
  };

  return (
    <section className="suggestion" aria-labelledby="suggestion-title">
      <h2 id="suggestion-title" className="suggestion__title">
        {learned === 0 && learning === 0 ? 'Dags att komma igång' : learning === 0 ? 'Bra jobbat!' : 'Snart slut på nya ord'}
      </h2>
      <p>
        {names.length === 1 ? (
          <>
            Nästa ordlista på tur är <strong>{names[0]}</strong>.
          </>
        ) : (
          <>
            Nästa ordlistor på tur är <strong>{names[0]}</strong> och <strong>{names[1]}</strong>.
          </>
        )}
      </p>
      <div className="actions">
        <button type="button" className="btn" onClick={add}>
          Lägg till
        </button>
        <button type="button" className="btn btn--quiet" onClick={dismiss}>
          Inte nu
        </button>
      </div>
    </section>
  );
}

function Overview({ learned }: { learned: number }) {
  const lib = useLibrary();
  const progress = useStore((s) => s.words);
  const spellingDone = useStore((s) => s.spellingDone.length);
  const sentenceResults = useStore((s) => s.sentences);
  const track = useStore((s) => s.settings.track);
  const phrases = usePhrases();
  const lists = completedLists(lib, progress, track);

  const sentences = useMemo(() => {
    if (!phrases.data) return null;
    const learnedIds = new Set(Object.keys(progress).filter((id) => progress[id].level === 2));
    const available = availablePhrases(phrases.data, learnedIds).filter((p) => p.level > 0);
    return { done: available.filter((p) => sentenceResults[p.id]).length, total: available.length };
  }, [phrases.data, progress, sentenceResults]);

  const items = [
    { value: String(learned), label: 'ord du kan', to: '/listor/larda' },
    { value: `${lists.done}/${lists.total}`, label: 'avklarade ordlistor', to: '/listor' },
    { value: `${spellingDone}/${SPELLING_SPEEDS.length * SPELLING_RANGES.length}`, label: 'bokstaveringsrutor', to: '/bokstavering' },
    { value: sentences ? `${sentences.done}/${sentences.total}` : '–', label: 'meningar förstådda', to: '/meningar' },
  ];

  return (
    <section className="section" aria-labelledby="overview-title">
      <h2 id="overview-title" className="section__title">
        Mitt lärande
      </h2>
      <ul className="ledger">
        {items.map((i) => (
          <li key={i.label}>
            <Link to={i.to} className="ledger__item">
              <span className="ledger__value">{i.value}</span>
              <span className="ledger__label">{i.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
