import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore, exportData, parseImport, type Theme } from '../../state/store';
import { toast } from '../../state/toast';
import { LEARNING_SYSTEMS } from '../../lib/learning';
import { WEEKLY_NEW_GOAL } from '../../lib/activity';
import { TRACKS } from '../../data/types';
import { Attribution, Confirm, NavRow, PageHeader, Slider, Switch } from '../../components/ui';
import { Icon } from '../../components/Icon';

const THEMES: { id: Theme; label: string }[] = [
  { id: 'system', label: 'Som enheten' },
  { id: 'light', label: 'Ljust' },
  { id: 'dark', label: 'Mörkt' },
];

export function SettingsPage() {
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const importData = useStore((s) => s.importData);
  const resetAll = useStore((s) => s.resetAll);
  const fileInput = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<ReturnType<typeof parseImport> | null>(null);
  const [importError, setImportError] = useState<string | null>(null);

  const download = () => {
    const blob = new Blob([JSON.stringify(exportData(), null, 1)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tsp-skolan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const readFile = async (file: File) => {
    setImportError(null);
    try {
      setPendingImport(parseImport(JSON.parse(await file.text())));
    } catch (e) {
      setImportError(e instanceof SyntaxError ? 'Filen är inte en giltig sparfil.' : (e as Error).message);
    }
  };

  return (
    <main className="main">
      <PageHeader title="Inställningar" />

      <section className="section section--first">
        <h2 className="section__title">Ordlistor</h2>
        <div className="settings">
          <fieldset className="choice-list">
            <legend className="visually-hidden">Vilka ordlistor du följer</legend>
            {TRACKS.map((t) => (
              <label key={t.id} className="radio-card">
                <input type="radio" name="track" checked={settings.track === t.id} onChange={() => update({ track: t.id })} />
                <span>
                  <span className="radio-card__label">{t.label}</span>
                  <span className="radio-card__description">
                    {t.description} Startsidan föreslår ordlistor härifrån, och veckomålet är {WEEKLY_NEW_GOAL[t.id]} nya tecken.
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Övningar</h2>
        <div className="settings">
          <Slider
            label="Repetition av ord du kan"
            description={
              settings.reviewCount === 0
                ? 'Bara nya ord i varje omgång.'
                : `${settings.reviewCount} av de 10 orden i varje omgång ord du redan kan, så att du inte glömmer dem. 2 är en bra balans.`
            }
            value={settings.reviewCount}
            min={0}
            max={5}
            onChange={(v) => update({ reviewCount: v })}
          />
          <Slider
            label="Tid innan videon visas i Teckna själv"
            description={settings.countdown === 0 ? 'Videon visas direkt.' : `Du har ${settings.countdown} sekunder på dig att teckna innan videon visas.`}
            value={settings.countdown}
            min={0}
            max={5}
            format={(v) => `${v} s`}
            onChange={(v) => update({ countdown: v })}
          />
          <Switch
            label="Visa videon direkt för nya ord"
            description="Första gången du ser ett ord visas videon utan nedräkning."
            checked={settings.skipCountdownFirstTime}
            onChange={(v) => update({ skipCountdownFirstTime: v })}
          />
          <Switch
            label="Upprepa videon i Se tecknet"
            description="Av: videon spelas en gång, med alla varianter, och du trycker på den för att se igen. Svarar du fel spelas den igen och upprepas medan rätt svar visas. På: videon stannar aldrig. Det kan hjälpa om svarsknapparna ibland inte reagerar på iPhone, eftersom Safari kan missa ett tryck som kommer precis när videon tar slut."
            checked={settings.choiceLoop}
            onChange={(v) => update({ choiceLoop: v })}
          />
          <Switch
            label="Veckomål för nya tecken"
            description={`Målet är ${WEEKLY_NEW_GOAL[settings.track]} nya tecken på 7 dagar. Startsidan visar hur nära du är och hur mycket du har repeterat. När du når målet föreslås Repetera, så att orden hinner sätta sig.`}
            checked={settings.weeklyGoal}
            onChange={(v) => update({ weeklyGoal: v })}
          />
          <Switch
            label="Föreslå nya ordlistor"
            description="När du har färre än 20 ord kvar att lära dig föreslår startsidan nästa ordlistor."
            checked={settings.askForLists}
            onChange={(v) => update({ askForLists: v })}
          />
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Inlärningssystem</h2>
        <div className="settings">
          <fieldset className="choice-list">
            <legend className="visually-hidden">Inlärningssystem</legend>
            {LEARNING_SYSTEMS.map((s) => (
              <label key={s.id} className="radio-card">
                <input type="radio" name="system" checked={settings.system === s.id} onChange={() => update({ system: s.id })} />
                <span>
                  <span className="radio-card__label">{s.label}</span>
                  <span className="radio-card__description">{s.description}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Utseende</h2>
        <div className="settings">
          <div className="setting setting--stacked">
            <span className="setting__label" id="theme-label">
              Tema
            </span>
            <div className="segmented" role="radiogroup" aria-labelledby="theme-label">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={settings.theme === t.id}
                  className="segmented__option"
                  onClick={() => update({ theme: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <h2 className="section__title">Mina framsteg</h2>
        <p className="muted small section__note">
          Framstegen sparas bara i den här webbläsaren. Spara en kopia om du vill flytta dem till en annan enhet.
        </p>
        <div className="rows">
          <button type="button" className="row" onClick={download}>
            <span className="nav-row__icon">
              <Icon name="download" />
            </span>
            <span className="row__text">
              <span className="row__title">Spara en kopia</span>
              <span className="row__detail">Laddar ner en fil med ord, listor och inställningar</span>
            </span>
          </button>
          <button type="button" className="row" onClick={() => fileInput.current?.click()}>
            <span className="nav-row__icon">
              <Icon name="upload" />
            </span>
            <span className="row__text">
              <span className="row__title">Läs in en kopia</span>
              <span className="row__detail">Ersätter framstegen i den här webbläsaren</span>
            </span>
          </button>
          <button type="button" className="row" onClick={() => setConfirmReset(true)}>
            <span className="nav-row__icon nav-row__icon--danger">
              <Icon name="trash" />
            </span>
            <span className="row__text">
              <span className="row__title">Nollställ allt</span>
              <span className="row__detail">Raderar alla framsteg, egna listor och inställningar</span>
            </span>
          </button>
        </div>
        {importError && (
          <p className="form-error" role="alert">
            {importError}
          </p>
        )}
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) readFile(file);
            e.target.value = '';
          }}
        />
      </section>

      <section className="section">
        <div className="rows">
          <NavRow to="/hjalp" icon="help" title="Hjälp" detail="Så fungerar övningarna och poängen" />
          <NavRow to="/valkommen" icon="book" title="Om TSP Skolan" detail="Startguiden och tack till källorna" />
        </div>
      </section>

      <Confirm
        open={confirmReset}
        title="Nollställa allt?"
        danger
        confirmLabel="Nollställ"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          resetAll();
          setConfirmReset(false);
          toast('Allt är nollställt');
        }}
      >
        <p>
          Alla ord i Lär mig och Kan, övningshistorik, bokstavering, meningar, egna ordlistor och inställningar raderas. Det går
          inte att ångra. Spara en kopia först om du vill kunna läsa in dem igen.
        </p>
      </Confirm>

      <Confirm
        open={!!pendingImport}
        title="Läsa in kopian?"
        confirmLabel="Läs in"
        onCancel={() => setPendingImport(null)}
        onConfirm={() => {
          if (pendingImport) importData(pendingImport);
          setPendingImport(null);
          toast('Kopian är inläst');
        }}
      >
        <p>
          Kopian innehåller {Object.keys(pendingImport?.words ?? {}).length} tillagda ord och {pendingImport?.customLists.length ?? 0} egna
          ordlistor. Det som finns sparat i den här webbläsaren nu ersätts.
        </p>
      </Confirm>

      <p className="muted small version">
        TSP Skolan 2.0. <Link to="/hjalp">Hjälp</Link>
      </p>
      <Attribution />
    </main>
  );
}
