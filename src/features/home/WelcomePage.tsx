import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { useStore } from '../../state/store';
import { toast } from '../../state/toast';
import { nextLists } from '../../lib/overview';
import { TRACKS } from '../../data/types';
import { BrandMark } from '../../components/BrandMark';
import { Attribution } from '../../components/ui';

/** Startguiden: visas första gången och går att öppna igen från startsidan. */
export function WelcomePage() {
  const lib = useLibrary();
  const navigate = useNavigate();
  const progress = useStore((s) => s.words);
  const setGuideSeen = useStore((s) => s.setGuideSeen);
  const addToLearning = useStore((s) => s.addToLearning);
  const waiting = useStore((s) => s.waitingLists);
  const track = useStore((s) => s.settings.track);
  const updateSettings = useStore((s) => s.updateSettings);
  const isNew = Object.keys(progress).length === 0;
  const first = nextLists(lib, progress, 2, waiting, track);

  const start = () => {
    setGuideSeen();
    if (isNew && first.length) {
      const added = addToLearning(first.flatMap((l) => l.wordIds));
      toast(`${added} ord från ${first.map((l) => l.name).join(' och ')} lades till`);
    }
    navigate('/', { replace: true });
  };

  const chooseMyself = () => {
    setGuideSeen();
    navigate('/listor', { replace: true });
  };

  return (
    <main className="welcome">
      <div className="welcome__inner">
        <BrandMark className="welcome__mark" />
        <h1 className="welcome__title">Välkommen till TSP Skolan</h1>

        <fieldset className="choice-list welcome__track">
          <legend className="welcome__legend">Vad vill du göra?</legend>
          {TRACKS.map((t) => (
            <label key={t.id} className="radio-card">
              <input type="radio" name="track" checked={track === t.id} onChange={() => updateSettings({ track: t.id })} />
              <span>
                <span className="radio-card__label">
                  {t.id === 'barn' ? 'Använda tecken med mitt barn' : 'Lära mig teckenspråk'}
                </span>
                <span className="radio-card__description">
                  {t.id === 'barn' ? t.description : 'Ord och exempelmeningar för vardagen, nivå för nivå.'}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="welcome__text">
          <p>
            Den här sidan är utvecklad för att förhoppningsvis göra det lite enklare och lite roligare att lära dig{' '}
            <strong>svenskt teckenspråk</strong> – oavsett om du är helt nybörjare eller redan kan lite grann.
          </p>
          <p>
            Att välja vilka ord man ska börja med är en hel vetenskap. Jag landade i att fokusera på ord som bygger fullständiga{' '}
            <strong>exempelmeningar</strong>, så att du kommer igång med meningar som förhoppningsvis går att använda i vardagen.
          </p>
          <p>Du börjar med att träna på ord i två övningar:</p>
          <ul className="welcome__list">
            <li>
              <strong>Se tecknet</strong> – du ser hur ett ord tecknas och väljer rätt ord.
            </li>
            <li>
              <strong>Teckna själv</strong> – du ser ordet, tecknar själv och jämför med videon.
            </li>
          </ul>
          <p>
            När du kan alla ord i en exempelmening blir meningen tillgänglig för träning. På så sätt går du steg för steg från
            enskilda ord till hela meningar.
          </p>
          <p>
            Det finns också en separat övning för <strong>bokstavering</strong>. Många ord i teckenspråk bokstaveras, och det kan gå
            fort!
          </p>
          <p>
            Har du ett litet barn finns det korta ordlistor med <strong>tecken som stöd</strong> medan barnet lär sig prata (TAKK).
            När de tar slut kan du fortsätta med teckenspråk, och tecknen du redan kan följer med.
          </p>
          <p>
            Ett stort tack till <strong>Teckenspråkslexikon vid Stockholms universitet</strong>, som gjort det möjligt att bygga den
            här sidan.
          </p>
        </div>

        <div className="welcome__actions">
          {isNew && first.length > 0 && (
            <p className="welcome__hint">
              Du börjar med <strong>{first[0].name}</strong>
              {first[1] && (
                <>
                  {' '}
                  och <strong>{first[1].name}</strong>
                </>
              )}
              .
            </p>
          )}
          <button type="button" className="btn btn--big btn--block" onClick={start}>
            {isNew ? 'Kom igång' : 'Till startsidan'}
          </button>
          {isNew && (
            <button type="button" className="btn btn--text btn--block" onClick={chooseMyself}>
              Jag vill välja ordlistor själv
            </button>
          )}
        </div>
        <Attribution />
      </div>
    </main>
  );
}
