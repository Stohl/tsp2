/**
 * Regler för hur ett ords framsteg ändras. Rena funktioner utan sidoeffekter, så att de går att testa.
 *
 * Nivåer: 0 = ej markerad, 1 = att lära mig, 2 = lärd.
 */

export type Level = 0 | 1 | 2;

export interface WordProgress {
  level: Level;
  /** 0–5. Vid 5 poäng räknas ordet som lärt. */
  points: number;
  correct: number;
  incorrect: number;
  /** När ordet senast övades (ISO-tid). Saknas om ordet aldrig övats. */
  last?: string;
  /** Repetition med intervall: när ordet ska repeteras nästa gång (ISO-tid). */
  due?: string;
  /** Repetition med intervall: nuvarande intervall i dagar. */
  interval?: number;
}

export type LearningSystem = 'points' | 'turbo' | 'spaced';

export const LEARNING_SYSTEMS: { id: LearningSystem; label: string; description: string }[] = [
  {
    id: 'points',
    label: 'Poäng',
    description: 'Rätt svar ger +1 och fel −1. Vid 5 poäng blir ordet lärt. Ett lärt ord som faller till 3 poäng går tillbaka till Att lära mig.',
  },
  {
    id: 'turbo',
    label: 'Kör så det ryker',
    description: 'Rätt svar flyttar ordet direkt till Lärda, fel svar direkt tillbaka till Att lära mig. För ord du redan känner dig säker på.',
  },
  {
    id: 'spaced',
    label: 'Repetition med intervall',
    description:
      'Som Poäng, men varje lärt ord får ett datum för nästa repetition (1, 3, 7, 14, 30 … dagar). Repetitionen tar de ord som väntat längst. Nytt – testa gärna.',
  },
];

export const MAX_POINTS = 5;
/** Ett lärt ord som faller till så här många poäng flyttas tillbaka till Att lära mig. */
export const FALLBACK_POINTS = 3;
/** Intervall i dagar för repetition med intervall. */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 120];

export const EMPTY_PROGRESS: WordProgress = { level: 0, points: 0, correct: 0, incorrect: 0 };

const DAY = 24 * 60 * 60 * 1000;
const addDays = (now: Date, days: number) => new Date(now.getTime() + days * DAY).toISOString();

export function nextInterval(current?: number): number {
  if (!current) return INTERVALS[0];
  return INTERVALS.find((i) => i > current) ?? INTERVALS[INTERVALS.length - 1];
}

export interface AnswerOutcome {
  progress: WordProgress;
  /** Ordet blev lärt av just det här svaret. */
  becameLearned: boolean;
}

/** Ett svar i en övning (Teckna själv / Se tecknet). */
export function applyAnswer(
  previous: WordProgress | undefined,
  correct: boolean,
  system: LearningSystem,
  now: Date = new Date(),
): AnswerOutcome {
  const p = previous ?? EMPTY_PROGRESS;
  const base: WordProgress = {
    ...p,
    correct: p.correct + (correct ? 1 : 0),
    incorrect: p.incorrect + (correct ? 0 : 1),
    last: now.toISOString(),
  };

  if (system === 'turbo') {
    if (correct) return { progress: { ...base, level: 2, points: MAX_POINTS }, becameLearned: p.level !== 2 };
    return { progress: { ...base, level: 1, points: p.level === 1 ? p.points : 0 }, becameLearned: false };
  }

  const points = Math.min(MAX_POINTS, Math.max(0, p.points + (correct ? 1 : -1)));
  let level: Level = p.level === 0 ? 1 : p.level; // ett ord man övar på hör hemma i Att lära mig
  if (points >= MAX_POINTS) level = 2;
  if (!correct && p.level === 2 && points <= FALLBACK_POINTS) level = 1;

  const progress: WordProgress = { ...base, level, points };
  const becameLearned = level === 2 && p.level !== 2;

  if (system === 'spaced') {
    if (level === 2) {
      const interval = becameLearned || !correct ? INTERVALS[0] : nextInterval(p.interval);
      progress.interval = interval;
      progress.due = addDays(now, interval);
    } else {
      delete progress.interval;
      delete progress.due;
    }
  }
  return { progress, becameLearned };
}

/** Ett ord med samma betydelse som just blev lärt följer med. */
export function learnAlong(previous: WordProgress | undefined, system: LearningSystem, now: Date = new Date()): WordProgress {
  const p = previous ?? EMPTY_PROGRESS;
  const next: WordProgress = { ...p, level: 2, points: MAX_POINTS, last: now.toISOString() };
  if (system === 'spaced') {
    next.interval = INTERVALS[0];
    next.due = addDays(now, INTERVALS[0]);
  }
  return next;
}

/** "Placera i lärda ord" under en övning. */
export function markLearned(previous: WordProgress | undefined, system: LearningSystem, now: Date = new Date()): WordProgress {
  const next = learnAlong(previous, system, now);
  return { ...next, correct: (previous?.correct ?? 0) + 1 };
}

/**
 * Byt nivå manuellt (statusknappen eller "markera alla").
 * Lärd ger 5 poäng. Från lärd till ej markerad nollställs poängen. Annars behålls poängen om inget anges.
 */
export function setLevel(previous: WordProgress | undefined, level: Level, points?: number): WordProgress {
  const p = previous ?? EMPTY_PROGRESS;
  let nextPoints = points ?? p.points;
  if (points === undefined) {
    if (level === 2) nextPoints = MAX_POINTS;
    else if (level === 0 && p.level === 2) nextPoints = 0;
    else if (level === 1 && p.points >= MAX_POINTS) nextPoints = MAX_POINTS - 1;
  }
  const next: WordProgress = { ...p, level, points: Math.min(MAX_POINTS, Math.max(0, nextPoints)) };
  if (level !== 2) {
    delete next.due;
    delete next.interval;
  }
  return next;
}

/** Är ordet försenat för repetition (repetition med intervall)? */
export function isDue(p: WordProgress, now: Date = new Date()): boolean {
  return p.level === 2 && (!p.due || new Date(p.due).getTime() <= now.getTime());
}
