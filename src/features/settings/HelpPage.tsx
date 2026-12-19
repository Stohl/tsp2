import { Link } from 'react-router-dom';
import { useStore } from '../../state/store';
import { LEARNING_SYSTEMS } from '../../lib/learning';
import { Attribution, PageHeader } from '../../components/ui';

export function HelpPage() {
  const system = useStore((s) => s.settings.system);
  const current = LEARNING_SYSTEMS.find((s) => s.id === system)!;

  return (
    <main className="main help">
      <PageHeader title="Hjälp" back="/installningar" />
      <p className="lead">
        TSP Skolan hjälper dig att lära dig svenskt teckenspråk med övningar, meningar och riktiga berättelser. Materialet kommer från
        Teckenspråkslexikon och STS-korpus vid Stockholms universitet.
      </p>

      <nav className="help__toc" aria-label="Innehåll">
        <a href="#ovningar">Övningar</a>
        <a href="#poang">Poäng</a>
        <a href="#listor">Ordlistor</a>
        <a href="#installningar">Inställningar</a>
        <a href="#fragor">Vanliga frågor</a>
      </nav>

      <section id="ovningar" className="help__section">
        <h2>Övningarna</h2>
        <h3>Teckna själv</h3>
        <p>
          Du ser ordet, till exempel HUND, och har några sekunder på dig att teckna det själv. Sedan visas videon så att du kan
          jämföra. Svara <em>Det kunde jag</em> eller <em>Behöver öva mer</em>. Hur lång tid du får ställer du in under{' '}
          <Link to="/installningar">Inställningar</Link>.
        </p>
        <h3>Se tecknet</h3>
        <p>
          Du ser videon och väljer rätt ord bland fyra. Bra för att träna igenkänning. Videon spelas en gång, med alla
          varianter av tecknet efter varandra (den variant du övar på först); tryck på den för att se igen. Svarar du rätt
          stannar videon. Svarar du fel spelas den igen och upprepas medan rätt svar visas lite längre. Under Inställningar kan du välja att
          videon i stället upprepas hela tiden.
        </p>
        <p>
          I båda övningarna finns <em>Jag kan det redan</em> för ord du redan kan. En omgång är tio ord: ord från Lär mig och
          några ord du kan, för repetition. På datorn kan du svara med piltangenterna (Teckna själv) eller siffrorna 1–4 (Se tecknet).
        </p>
        <h3>Bokstavering</h3>
        <p>
          Många ord bokstaveras. Träna på att känna igen dem i tre hastigheter och fem ordlängder, från 2–3 bokstäver till 6 eller
          fler. Alla rätt i en omgång gör rutan grön – klara alla 15! Överst finns också handalfabetet: titta på alla bokstäver från A till Ö,
          en i taget med bokstaven stor över videon, eller öva med Teckna själv och Se tecknet i slumpad ordning och lite snabbare takt. I Se
          tecknet kan du svara med bokstavsknapparna eller med mobilens tangentbord. Svarar du fel visas rätt bokstav över
          videon tills du har svarat rätt. Tiden tas, med tre sekunder extra per fel, och de tio snabbaste omgångarna hamnar på
          en topplista. Bokstäverna hör inte till Lär mig och Kan
          och finns inte i ordlistorna, så de kommer aldrig med i de vanliga övningarna. Senaste resultatet visas under knapparna.
        </p>
        <h3>Meningar</h3>
        <p>
          När du kan alla tecken som är kopplade till en exempelmening i Teckenspråkslexikon blir den tillgänglig. Det är de
          tecken lexikonet har markerat i meningen, inte nödvändigtvis varje ord i den svenska texten. Meningarna är indelade i
          nivå 1–4 efter svårighet.
        </p>
        <p>
          Du ser meningen tecknas och fyller i de ord som saknas med ordbrickorna. Resten av meningen är dold. Med{' '}
          <em>Visa fler ord</em> fylls en tredjedel av de dolda orden i, småorden först. Det påverkar inte resultatet. I facit kan
          du trycka på ett understruket ord för att se tecknet igen. Knappen uppe till höger ändrar hastigheten på videon.
          Meningar du inte klarade kommer tillbaka oftare. Stänger du av <em>Fyll i luckor</em> visas hela meningen och du bedömer
          själv om du förstod.
        </p>
        <h3>Berättelser</h3>
        <p>
          Berättelser och samtal från STS-korpus med översättning som rullar i takt med videon. Scrolla i texten för att spola.
          Med <em>Gissa</em> döljs översättningen och videon pausar efter varje replik, så att du kan se igen, visa texten och
          fortsätta. I inställningarna i spelaren väljer du vad som visas i kolumnerna.
        </p>
        <h3>Tecken för tecken</h3>
        <p>
          En berättelse delas i block, ett för varje svensk översättning. Under videon står blockets tecken i den ordning de
          tecknas, och rutan för tecknet som tecknas just nu lyser. Några tecken är luckor som du fyller i med ordbrickorna.
          Pekningar visas som (pekar) och beskrivande tecken som (beskriver). Bokstaveringar visas som rutor, en per bokstav, och
          ögat visar bokstäverna. Tryck på ett tecken för att se just det igen, i halv hastighet. Efter
          Kontrollera ser du rätt och fel och översättningen. Orden är tecknens grundbetydelse, som korpusen anger dem, och inte
          alltid betydelsen i just sammanhanget.
        </p>
        <h3>Lekrummet</h3>
        <p>
          Gör egna ordlistor, dela dem med en länk och öva på alla ord i flera listor på en gång. I stora övningar visas alltid
          nedräkningen.
        </p>
      </section>

      <section id="poang" className="help__section">
        <h2>Så fungerar poängen</h2>
        <p>
          Du använder just nu <strong>{current.label}</strong>. {current.description}
        </p>
        <ul className="help__list">
          {LEARNING_SYSTEMS.map((s) => (
            <li key={s.id}>
              <strong>{s.label}:</strong> {s.description}
            </li>
          ))}
        </ul>
        <p>
          När ett ord flyttas till Kan följer dess varianter med, eftersom de ofta är nästan likadana. Byt system under{' '}
          <Link to="/installningar">Inställningar</Link>.
        </p>
      </section>

      <section id="listor" className="help__section">
        <h2>Ordlistor och status</h2>
        <p>Ett ord du har lagt till är i ett av två lägen:</p>
        <ul className="help__list">
          <li>
            <span className="tag tag--learning">Lär mig</span> – ordet kommer med när du övar. Svarar du rätt några gånger
            flyttas det till Kan.
          </li>
          <li>
            <span className="tag tag--learned">Kan</span> – du kan ordet. Det dyker upp ibland som repetition, så att du inte
            glömmer det.
          </li>
        </ul>
        <p>
          Övriga ord finns i lexikonet men kommer inte med i övningarna. Tryck på ett ord för att lägga till det, eller för att
          ändra läget.
        </p>
        <p>
          <Link to="/listor">Ordlistor</Link> har två delar. <em>Teckenspråk</em> är för dig som vill lära dig svenskt
          teckenspråk, i Nivå 1–4 och Fortsättning. <em>Tecken med barn</em> är nio korta listor med tecken som stöd (TAKK) för
          föräldrar och små barn: vardag, mat, att prata med varandra, familj, kroppen, djur, lek och ute. Vilken del du följer väljer du i
          startguiden och under Inställningar. Startsidan föreslår listor från den delen. När barnlistorna är slut föreslår den att
          du fortsätter med teckenspråk. Tecknen är desamma i båda delarna, så det du kan räknas i båda.
        </p>
        <p>
          Under <Link to="/listor">Ordlistor</Link> kan du markera alla ord i en lista på en gång: <em>Kan dessa</em> (till Kan),{' '}
          <em>Behöver repetera</em> (Lär mig, en bit på väg), <em>Vill lära mig</em> (Lär mig från början) eller <em>Vänta</em>{' '}
          (inte med i övningarna än, och listan föreslås inte på startsidan förrän du väljer något annat för den).
        </p>
        <p>
          När du har färre än 20 ord kvar att lära dig föreslår startsidan nästa ordlistor. Förslaget kan stängas av under
          Inställningar.
        </p>
        <p>
          Startsidan visar också hur många nya tecken du har börjat på de senaste 7 dagarna, och hur många gånger du har
          repeterat tecken du kan. Veckomålet är 40 nya tecken, eller 20 med Tecken med barn. När du når det föreslås Repetera, eftersom ord sitter
          bäst när man tar fram dem några gånger till, med några dagars mellanrum, i stället för många gånger samma dag. Det kan
          stängas av under Inställningar.
        </p>
      </section>

      <section id="installningar" className="help__section">
        <h2>Inställningar</h2>
        <ul className="help__list">
          <li>
            <strong>Repetition av ord du kan:</strong> hur många av de tio orden i en omgång som är ord du redan kan (0–5). 2 är en bra balans.
          </li>
          <li>
            <strong>Tid innan videon visas:</strong> 0 sekunder visar videon direkt, 3 är standard och 5 ger mer tid att fundera.
          </li>
          <li>
            <strong>Nollställ allt</strong> raderar alla framsteg, egna listor och inställningar och går inte att ångra. Spara en kopia
            först om du vill kunna läsa in dem igen.
          </li>
        </ul>
      </section>

      <section id="fragor" className="help__section">
        <h2>Vanliga frågor</h2>
        <h3>Varför ser jag flera videor för samma ord?</h3>
        <p>
          Många tecken har flera varianter – olika sätt att teckna samma ord. Appen visar alla varianter efter varandra så att du lär
          dig känna igen dem, men det räcker att öva på en: när ordet hamnar i Kan gör alla varianter det. Tecken som är markerade som utdöda i
          Teckenspråkslexikon ska vara borttagna.
        </p>
        <h3>Hur många ord behöver jag för meningar?</h3>
        <p>
          Det varierar. Vissa meningar har bara två eller tre kopplade tecken, andra fler. Under <Link to="/meningar">Meningar</Link> ser du vilka
          ord som skulle öppna flest nya meningar.
        </p>
        <h3>Var sparas mina framsteg?</h3>
        <p>
          I den här webbläsaren på den här enheten. Använder du flera enheter kan du spara en kopia under Inställningar och läsa in
          den på den andra enheten.
        </p>
      </section>
      <Attribution />
    </main>
  );
}
