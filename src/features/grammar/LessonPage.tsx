import { useEffect } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Attribution, PageHeader } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { CHAPTERS, isofUrl, lessonById, neighbours } from './content';
import { ExampleCard } from './examples';
import { useGrammar } from './store';
import type { Lesson } from './types';
import './grammar.css';

export function LessonPage() {
  const { lesson: id } = useParams();
  const lesson = id ? lessonById.get(id) : undefined;
  if (!lesson) return <Navigate to="/grammatik" replace />;
  return <LessonView key={lesson.id} lesson={lesson} />;
}

function LessonView({ lesson }: { lesson: Lesson }) {
  const markRead = useGrammar((s) => s.markRead);
  const result = useGrammar((s) => s.results[lesson.id]);
  useEffect(() => markRead(lesson.id), [lesson.id, markRead]);

  const chapter = CHAPTERS.find((c) => c.id === lesson.chapter);
  const { prev, next } = neighbours(lesson.id);
  const usesCorpus = lesson.sections.some((s) => s.examples?.some((e) => e.type === 'clip'));

  return (
    <main className="main gr-lesson">
      <PageHeader title={lesson.title} back="/grammatik" />
      {chapter && <p className="gr-lesson__chapter">{chapter.title}</p>}
      <p className="lead gr-lesson__summary">{lesson.summary}</p>

      {lesson.sections.map((section, i) => (
        <section key={i} className="gr-section">
          {section.heading && <h2 className="gr-section__title">{section.heading}</h2>}
          {section.text.map((p, j) => (
            <p key={j} className="gr-text">
              {p}
            </p>
          ))}
          {section.list && (
            <dl className="gr-terms">
              {section.list.map(([term, desc]) => (
                <div key={term} className="gr-terms__row">
                  <dt>{term}</dt>
                  <dd>{desc}</dd>
                </div>
              ))}
            </dl>
          )}
          {section.examples && section.examples.length > 0 && (
            <div className="gr-examples">
              {section.examples.map((example, j) => (
                <ExampleCard key={j} example={example} />
              ))}
            </div>
          )}
          {section.links && (
            <div className="gr-links">
              {section.links.map((l) => (
                <Link key={l.to} to={l.to} className="btn btn--quiet">
                  {l.label}
                </Link>
              ))}
            </div>
          )}
        </section>
      ))}

      {lesson.exercise && (
        <section className="gr-practice">
          <div className="gr-practice__text">
            <p className="gr-practice__kicker">Öva</p>
            <h2 className="gr-practice__title">{lesson.exercise.title}</h2>
            <p className="gr-practice__intro">{lesson.exercise.intro}</p>
            {result && (
              <p className="gr-practice__result">
                Senast {result.lastCorrect} av {result.lastTotal} rätt · bästa {result.best} %
              </p>
            )}
          </div>
          <Link to={`/grammatik/${lesson.id}/ova`} className="btn btn--big">
            {result ? 'Öva igen' : 'Börja öva'}
          </Link>
        </section>
      )}

      <section className="gr-section gr-isof">
        <h2 className="gr-section__title">Läs mer hos Isof</h2>
        <ul className="gr-isof__list">
          {lesson.isof.map(([path, title]) => (
            <li key={path}>
              <a href={isofUrl(path)} target="_blank" rel="noreferrer">
                {title}
                <Icon name="external" size={16} />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <nav className="gr-pager" aria-label="Lektioner">
        {prev ? (
          <Link to={`/grammatik/${prev.id}`} className="gr-pager__link">
            <Icon name="back" size={18} />
            <span>
              <span className="gr-pager__label">Föregående</span>
              {prev.title}
            </span>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link to={`/grammatik/${next.id}`} className="gr-pager__link gr-pager__link--next">
            <span>
              <span className="gr-pager__label">Nästa</span>
              {next.title}
            </span>
            <Icon name="forward" size={18} />
          </Link>
        )}
      </nav>

      <Attribution />
      {usesCorpus && <Attribution source="korpus" />}
    </main>
  );
}
