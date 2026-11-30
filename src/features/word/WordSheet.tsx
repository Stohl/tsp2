import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAsync, useLibrary } from '../../data/hooks';
import { lexikonWordUrl, loadWordDetails, relatedWords, variantsOf, withVariantsNotKnown } from '../../data/load';
import type { Word, WordDetails } from '../../data/types';
import { useLevel, useStore } from '../../state/store';
import { Icon } from '../../components/Icon';
import { Video } from '../../components/Video';
import { SignVideo } from '../../components/SignVideo';
import { Progress, Sheet, StatusDot } from '../../components/ui';
import { MAX_POINTS } from '../../lib/learning';

const PARAM = 'ord';

/** Öppna ordkortet för ett ord från vilken vy som helst. Bakåtknappen stänger det. */
export function useWordSheet() {
  const [, setParams] = useSearchParams();
  return useCallback(
    (id: string) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set(PARAM, id);
          return next;
        },
        { state: { wordSheet: true } },
      ),
    [setParams],
  );
}

export function WordSheetHost() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const lib = useLibrary();
  const id = params.get(PARAM);
  const word = id ? lib.byId.get(id) : undefined;

  const close = () => {
    if ((location.state as { wordSheet?: boolean } | null)?.wordSheet) navigate(-1);
    else
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.delete(PARAM);
          return next;
        },
        { replace: true },
      );
  };

  return (
    <Sheet
      open={!!word}
      onClose={close}
      wide
      title={
        word && (
          <span className="word-title">
            <span className="gloss gloss--small">{word.word}</span>
            {word.description && <span className="gloss__desc">{word.description}</span>}
          </span>
        )
      }
    >
      {word && <WordCard key={word.id} word={word} />}
    </Sheet>
  );
}

/**
 * Ordets status som en mening och nästa steg som knapp, i stället för tre likvärdiga knappar.
 * Inte tillagt → Lär mig → Kan.
 */
function WordStatus({ word }: { word: Word }) {
  const level = useLevel(word.id);
  const points = useStore((s) => s.words[word.id]?.points ?? 0);
  const system = useStore((s) => s.settings.system);
  const setLevel = useStore((s) => s.setLevel);
  const addToLearning = useStore((s) => s.addToLearning);
  const lib = useLibrary();
  /** Kan: varianterna följer med, de är ofta nästan likadana. */
  const markKnown = () => setLevel(withVariantsNotKnown(lib, [word.id], useStore.getState().words), 2);
  /** Ta bort från övningen: även varianter som ligger i Lär mig. */
  const remove = () => {
    const words = useStore.getState().words;
    const learning = relatedWords(lib, word).filter((w) => words[w.id]?.level === 1);
    setLevel([word.id, ...learning.map((w) => w.id)], 0);
  };

  // Bokstäverna hör inte till Lär mig/Kan: de övas med handalfabetet under Bokstavering
  if (lib.letterIds.has(word.id)) {
    return (
      <div className="word-status word-status--letter">
        <p className="word-status__text">Bokstäverna övar du med handalfabetet under Bokstavering, från A till Ö.</p>
        <Link to="/bokstavering" className="btn btn--small btn--quiet word-status__link">
          Öva handalfabetet
        </Link>
      </div>
    );
  }

  if (level === 0) {
    return (
      <div className="word-status__actions">
        <button type="button" className="btn btn--small" onClick={() => addToLearning([word.id], { first: true })}>
          <Icon name="plus" size={16} /> Lär mig det här tecknet
        </button>
        <button type="button" className="btn btn--text btn--small" onClick={markKnown}>
          Jag kan det redan
        </button>
      </div>
    );
  }

  if (level === 1) {
    return (
      <div className="word-status word-status--learning">
        <p className="word-status__title">
          <StatusDot level={1} title="" /> Du lär dig det här tecknet
        </p>
        <p className="word-status__text">
          Kommer med när du övar. Svarar du rätt {system === 'turbo' ? 'en gång' : 'några gånger'} flyttas det till Kan.
        </p>
        {system !== 'turbo' && <Progress value={points} max={MAX_POINTS} label="Hur nära tecknet är att flyttas till Kan" />}
        <div className="word-status__actions">
          <button type="button" className="btn btn--quiet btn--small" onClick={markKnown}>
            Jag kan det nu
          </button>
          <button type="button" className="btn btn--text btn--small" onClick={remove}>
            Ta bort från övningen
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="word-status word-status--known">
      <p className="word-status__title">
        <StatusDot level={2} title="" /> Du kan det här tecknet
      </p>
      <p className="word-status__text">Dyker upp ibland som repetition, så att du inte glömmer det.</p>
      <div className="word-status__actions">
        <button type="button" className="btn btn--quiet btn--small" onClick={() => setLevel([word.id], 1)}>
          Öva på det igen
        </button>
      </div>
    </div>
  );
}

function WordCard({ word }: { word: Word }) {
  const lib = useLibrary();
  const allProgress = useStore((s) => s.words);
  const details = useAsync(() => loadWordDetails(word.id), [word.id]);
  const openWord = useWordSheet();
  const variants = variantsOf(lib, word).slice(1);
  const d = details.data;

  return (
    <div className="word-card">
      <WordStatus word={word} />

      <SignVideo word={word} withVariants={false} />

      {d?.comments.length ? <p className="notice">{d.comments.join('. ')}</p> : null}

      {d?.form && (
        <section>
          <h3 className="word-card__heading">Så tecknas det</h3>
          <p className="word-card__form">{d.form}</p>
        </section>
      )}

      {variants.length > 0 && (
        <section>
          <h3 className="word-card__heading">Andra varianter</h3>
          <div className="chips">
            {variants.map((v, i) => (
              <button key={v.id} type="button" className="chip" onClick={() => openWord(v.id)}>
                <StatusDot level={allProgress[v.id]?.level ?? 0} />
                Variant {i + 2}
                {v.description ? ` (${v.description})` : ''}
              </button>
            ))}
          </div>
        </section>
      )}

      {d && d.examples.length > 0 && <Examples examples={d.examples} />}

      {word.subjects.length > 0 && (
        <section>
          <h3 className="word-card__heading">Kategorier</h3>
          <div className="chips">
            {word.subjects.map((s) => (
              <Link key={s} className="chip" to={`/lexikon?kategori=${s}`}>
                {lib.subjects[s]}
              </Link>
            ))}
          </div>
        </section>
      )}

      {d && d.occurrences.length > 0 && (
        <p className="word-card__meta">
          Förekomster: {d.occurrences.map((o) => `${o.source} ${o.count}`).join(', ')}
          {word.wordClass ? `. Ordklass: ${word.wordClass}` : ''}.
        </p>
      )}

      <a className="btn btn--quiet" href={lexikonWordUrl(word.id)} target="_blank" rel="noreferrer">
        <Icon name="external" size={18} />
        Öppna i Teckenspråkslexikon
      </a>
    </div>
  );
}

const EXAMPLES_SHOWN = 6;

function Examples({ examples }: { examples: WordDetails['examples'] }) {
  const [playing, setPlaying] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const shown = all ? examples : examples.slice(0, EXAMPLES_SHOWN);

  return (
    <section>
      <h3 className="word-card__heading">Exempelmeningar</h3>
      <ul className="examples">
        {shown.map((e) => {
          const open = playing === e.phraseId;
          return (
            <li key={e.phraseId} className="examples__item">
              <button
                type="button"
                className="examples__button"
                aria-expanded={open}
                disabled={!e.video}
                onClick={() => setPlaying(open ? null : e.phraseId)}
              >
                <Icon name={open ? 'close' : 'play'} size={16} />
                <span>{e.text}</span>
              </button>
              {open && e.video && <Video src={e.video} label={e.text} className="video--phrase" />}
            </li>
          );
        })}
      </ul>
      {examples.length > EXAMPLES_SHOWN && (
        <button type="button" className="btn btn--text examples__more" onClick={() => setAll(!all)}>
          {all ? 'Visa färre' : `Visa alla ${examples.length} meningar`}
        </button>
      )}
    </section>
  );
}
