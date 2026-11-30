import { Link } from 'react-router-dom';
import { Attribution, NavRow, PageHeader } from '../../components/ui';
import { CHAPTERS, ISOF_URL, lessonsIn } from './content';
import { useGrammar } from './store';
import './grammar.css';

/** Grammatik: kapitel och lektioner. */
export function GrammarPage() {
  const read = useGrammar((s) => s.read);
  const results = useGrammar((s) => s.results);

  return (
    <main className="main">
      <PageHeader title="Grammatik" />
      <p className="lead">
        Korta lektioner om hur svenskt teckenspråk fungerar. Exemplen är videor ur Teckenspråkslexikon och STS-korpus, och i
        övningarna spelas tecknen upp i ordning – så att du ser var HAR-GJORT, SKA och INTE hamnar.
      </p>

      {CHAPTERS.map((chapter) => (
        <section key={chapter.id} className="section">
          <h2 className="section__title">{chapter.title}</h2>
          <p className="gr-chapter__desc">{chapter.description}</p>
          <div className="rows">
            {lessonsIn(chapter.id).map((lesson) => {
              const result = results[lesson.id];
              const meta = result ? `${result.best} %` : read[lesson.id] ? 'Läst' : undefined;
              return (
                <NavRow key={lesson.id} to={`/grammatik/${lesson.id}`} title={lesson.title} detail={lesson.summary} meta={meta} />
              );
            })}
          </div>
        </section>
      ))}

      <section className="section gr-about">
        <h2 className="section__title">Om lektionerna</h2>
        <p>
          Lektionerna följer upplägget i Isofs webbutbildning{' '}
          <a href={ISOF_URL} target="_blank" rel="noreferrer">
            Det svenska teckenspråkets grammatik
          </a>
          , men texterna är skrivna för den här appen. Varje lektion länkar till Isofs sidor om samma sak, med fler förklaringar
          och exempelfilmer.
        </p>
        <p>
          Glosmeningarna byggs av lexikonets videor, ett tecken i taget. De visar ordningen mellan tecknen, men inte övergångarna
          eller ansiktets grammatik. Läs mer i <Link to="/grammatik/glosor">Så läser du glosor</Link>.
        </p>
        <Attribution />
        <Attribution source="korpus" />
      </section>
    </main>
  );
}
