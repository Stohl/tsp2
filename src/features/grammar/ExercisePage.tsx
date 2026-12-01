import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useAsync, useLibrary } from '../../data/hooks';
import { loadPhrases, loadWordDetails } from '../../data/load';
import { seededRng } from '../../lib/random';
import { Video } from '../../components/Video';
import { EmptyState, LoadError, Segments, Spinner } from '../../components/ui';
import { useTapGuard } from '../../components/useTapGuard';
import { SessionTop } from '../practice/PracticePage';
import { SessionResults } from '../practice/SessionResults';
import { lessonById } from './content';
import { acceptedOrder, buildQuestions, usableForm } from './exercises';
import { cleanSentence } from './examples';
import { ClipVideo, SignSequence } from './media';
import { useGrammar } from './store';
import { CLIPS } from './clips';
import type { Lesson, Question, SignRef } from './types';
import './grammar.css';

export function ExercisePage() {
  const { lesson: id } = useParams();
  const lesson = id ? lessonById.get(id) : undefined;
  if (!lesson) return <Navigate to="/grammatik" replace />;
  if (!lesson.exercise) return <Navigate to={`/grammatik/${lesson.id}`} replace />;
  return <Runner key={lesson.id} lesson={lesson} />;
}

interface Answer {
  given: string;
  correct: boolean;
}

function Runner({ lesson }: { lesson: Lesson }) {
  const exercise = lesson.exercise!;
  const lib = useLibrary();
  const navigate = useNavigate();
  const saveResult = useGrammar((s) => s.saveResult);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 1e9));
  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const exit = () => navigate(`/grammatik/${lesson.id}`);

  const questions = useAsync(async () => {
    const rng = seededRng(seed);
    const tasks = exercise.tasks;
    const phrases = tasks.some((t) => t.type === 'phrase') ? await loadPhrases() : [];
    const forms = new Map<string, string>();
    const formIds = tasks.flatMap((t) => (t.type === 'form' ? t.pool : []));
    if (formIds.length > 0) {
      const details = await Promise.all(formIds.map((wid) => loadWordDetails(wid).then((d) => [wid, d.form] as const)));
      for (const [wid, form] of details) if (usableForm(form)) forms.set(wid, form);
    }
    return buildQuestions(tasks, { lib, phrases, forms, rng });
  }, [seed]);

  const list = questions.data ?? [];
  const finished = started && list.length > 0 && index >= list.length;

  useEffect(() => {
    if (finished) saveResult(lesson.id, answers.filter((a) => a.correct).length, answers.length);
    // Sparas en gång när omgången är klar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finished]);

  if (questions.error) {
    return (
      <main className="main session">
        <SessionTop title={exercise.title} onExit={exit} />
        <LoadError message={questions.error} retry={questions.retry} />
      </main>
    );
  }

  if (!started) {
    return (
      <main className="main session">
        <SessionTop title={exercise.title} onExit={exit} />
        <div className="gr-start">
          <p className="gr-start__kicker">{lesson.title}</p>
          <h1 className="gr-start__title">{exercise.title}</h1>
          <p className="gr-start__intro">{exercise.intro}</p>
          {questions.data && <p className="gr-start__count">{list.length} frågor</p>}
          {questions.data ? (
            list.length > 0 ? (
              <button type="button" className="btn btn--big btn--block" onClick={() => setStarted(true)}>
                Börja
              </button>
            ) : (
              <EmptyState title="Det gick inte att göra frågor">Försök igen senare.</EmptyState>
            )
          ) : (
            <Spinner label="Förbereder övningen" />
          )}
        </div>
      </main>
    );
  }

  if (finished) {
    return (
      <main className="main session">
        <SessionResults
          title={exercise.title}
          items={list.map((q, i) => ({
            text: q.label,
            detail: answers[i]?.correct ? undefined : mistake(q, answers[i]?.given ?? ''),
            correct: !!answers[i]?.correct,
          }))}
          onAgain={() => {
            setSeed(Math.floor(Math.random() * 1e9));
            setIndex(0);
            setAnswers([]);
          }}
          onDone={exit}
        />
      </main>
    );
  }

  const q = list[index];
  const given = answers[index] ?? null;
  const answer = (value: string, correct: boolean) =>
    setAnswers((a) => (a[index] ? a : [...a.slice(0, index), { given: value, correct }]));
  const next = () => setIndex((i) => i + 1);

  return (
    <main className="main session">
      <SessionTop title={exercise.title} onExit={exit}>
        <Segments results={list.map((_, i) => (answers[i] ? answers[i].correct : null))} current={index} />
      </SessionTop>
      <QuestionStep
        key={`${seed}-${index}`}
        q={q}
        given={given}
        onAnswer={answer}
        onNext={next}
        last={index === list.length - 1}
      />
    </main>
  );
}

/** Vad som visas under ett fel svar i resultatet. Är raden redan det rätta svaret visas bara vad man svarade. */
function mistake(q: Question, given: string): string {
  const short = (s: string) => (s.length > 60 ? `${s.slice(0, 57)}…` : s);
  const right = rightAnswer(q);
  return q.label === right ? `Du svarade: ${short(given)}` : `Rätt: ${short(right)} – du svarade: ${short(given)}`;
}

function rightAnswer(q: Question): string {
  return q.kind === 'order' ? q.signs.map((s) => s.gloss).join(' ') : q.answer;
}

// ------------------------------------------------------------------ En fråga

function QuestionStep({
  q,
  given,
  onAnswer,
  onNext,
  last,
}: {
  q: Question;
  given: Answer | null;
  onAnswer: (value: string, correct: boolean) => void;
  onNext: () => void;
  last: boolean;
}) {
  const ready = useTapGuard(400);
  const answered = given !== null;

  // Enter går vidare, siffror väljer svar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      if (answered && e.key === 'Enter') {
        e.preventDefault();
        onNext();
      } else if (!answered && q.kind !== 'order') {
        const n = Number(e.key);
        if (n >= 1 && n <= q.options.length) pick(q.options[n - 1]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const pick = (option: string) => {
    if (answered || q.kind === 'order' || !ready()) return;
    onAnswer(option, option === q.answer);
  };

  return (
    <div className="step gr-step">
      {q.kind === 'order' ? (
        <OrderStep q={q} answered={answered} onAnswer={onAnswer} />
      ) : (
        <>
          <div className="step__stage">
            <QuestionMedia q={q} answered={answered} />
          </div>
          <h2 className="step__question">{q.prompt}</h2>
          <div className={`choices${choicesLayout(q.options)}`}>
            {q.options.map((option, i) => {
              const state = !answered ? '' : option === q.answer ? 'is-right' : option === given.given ? 'is-wrong' : 'is-faded';
              return (
                <button
                  key={option}
                  type="button"
                  className={`choice gr-choice ${state}`}
                  disabled={answered}
                  onClick={() => pick(option)}
                  aria-keyshortcuts={String(i + 1)}
                >
                  <span className="gr-choice__text">{option}</span>
                </button>
              );
            })}
          </div>
        </>
      )}

      {answered && (
        <div className="gr-after">
          <div className={`feedback ${given.correct ? 'is-right' : 'is-wrong'}`} role="status">
            <p className="feedback__text">
              {given.correct ? (
                'Rätt!'
              ) : (
                <>
                  Rätt svar: <span className="gr-feedback__answer">{rightAnswer(q)}</span>
                </>
              )}
            </p>
          </div>
          <Reveal q={q} />
          <button type="button" className="btn btn--big btn--block" onClick={onNext}>
            {last ? 'Se resultatet' : 'Nästa'}
          </button>
        </div>
      )}
    </div>
  );
}

function QuestionMedia({ q, answered }: { q: Question; answered: boolean }) {
  const lib = useLibrary();
  switch (q.kind) {
    case 'sign': {
      const word = lib.byId.get(q.wordId);
      return (
        <>
          {q.hint && <p className="gr-step__hint">{q.hint}</p>}
          {q.gloss && <p className="gr-step__gloss">{q.gloss}</p>}
          {word ? <Video src={word.video} loop paused={answered} label="Tecknet" /> : null}
        </>
      );
    }
    case 'clip':
      // Översättningen visas från början: frågan gäller vad handen gör, inte vad meningen betyder
      return (
        <>
          <p className="gr-step__meaning">’{CLIPS[q.clip].meaning}’</p>
          <ClipVideo clipId={q.clip} loop paused={answered} />
        </>
      );
    case 'sequence':
      return <SignSequence signs={q.signs} loop hideGlosses={!answered} paused={answered} />;
    case 'phrase':
      return (
        <>
          {q.hint && <p className="gr-step__hint">{q.hint}</p>}
          <Video src={q.video} loop paused={answered} label="Meningen" />
        </>
      );
    default:
      return null;
  }
}

/** Långa alternativ i en kolumn, korta tal på en rad */
function choicesLayout(options: string[]): string {
  if (options.every((o) => o.length <= 2)) return ' gr-choices--numbers';
  return options.some((o) => o.length > 22) ? ' gr-choices--list' : '';
}

/** Det som visas efter svaret: meningen i text, klippets översättning eller glosorna. */
function Reveal({ q }: { q: Question }) {
  if (q.kind === 'phrase')
    return (
      <>
        <p className="gr-reveal">’{cleanSentence(q.text)}’</p>
        {q.explain && <p className="gr-reveal gr-reveal--note">{q.explain}</p>}
      </>
    );
  if (q.kind === 'clip') return <p className="gr-reveal gr-reveal--gloss">{CLIPS[q.clip].gloss}</p>;
  if (q.kind === 'sign' && q.reveal) return <p className="gr-reveal">’{q.reveal}’</p>;
  if (q.kind === 'order' && q.note) return <p className="gr-reveal gr-reveal--note">{q.note}</p>;
  if (q.kind === 'sequence') return <p className="gr-reveal gr-reveal--gloss">{q.signs.map((s) => s.gloss).join(' ')}</p>;
  return null;
}

// ------------------------------------------------------------------ Lägg tecknen i ordning

function OrderStep({
  q,
  answered,
  onAnswer,
}: {
  q: Extract<Question, { kind: 'order' }>;
  answered: boolean;
  onAnswer: (value: string, correct: boolean) => void;
}) {
  const [placed, setPlaced] = useState<number[]>([]);
  const ready = useTapGuard(300);
  const chosen: SignRef[] = placed.map((i) => q.tiles[i]);
  const complete = placed.length === q.tiles.length;
  const correct = acceptedOrder(chosen, q.signs, q.also);

  const check = () => {
    if (!complete || answered) return;
    onAnswer(chosen.map((s) => s.gloss).join(' '), correct);
  };

  return (
    <>
      <div className="gr-order__task">
        <p className="gr-order__label">Teckna</p>
        <p className="gr-order__meaning">’{q.meaning}’</p>
      </div>
      <div className={`gr-order__slots${answered ? (correct ? ' is-right' : ' is-wrong') : ''}`} aria-label="Din mening">
        {q.tiles.map((_, slot) => {
          const tile = placed[slot];
          return tile === undefined ? (
            <span key={slot} className="gr-order__slot" aria-label="tom plats" />
          ) : (
            <button
              key={slot}
              type="button"
              className="gr-order__placed"
              disabled={answered}
              onClick={() => setPlaced((p) => p.filter((_, i) => i !== slot))}
              aria-label={`${q.tiles[tile].gloss}, ta bort`}
            >
              {q.tiles[tile].gloss}
            </button>
          );
        })}
      </div>
      {!answered ? (
        <>
          <div className="gr-order__tiles">
            {q.tiles.map((t, i) => (
              <button
                key={i}
                type="button"
                className={`cloze__chip${placed.includes(i) ? ' is-used' : ''}`}
                disabled={placed.includes(i)}
                onClick={() => ready() && setPlaced((p) => [...p, i])}
              >
                {t.gloss}
              </button>
            ))}
          </div>
          <button type="button" className="btn btn--big btn--block" disabled={!complete} onClick={check}>
            Kontrollera
          </button>
        </>
      ) : (
        <div className="step__stage">
          <SignSequence signs={q.signs} />
        </div>
      )}
    </>
  );
}
