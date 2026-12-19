import type { Track } from '../data/types';
import type { WordProgress } from './learning';

/**
 * Dagbok över övningen: vilka tecken som var nya och vilka som repeterades, per dag.
 * Ett tecken är nytt den dag man svarar på det för första gången. Ett tecken repeteras när man svarar på det
 * och det redan stod i Kan. Varje tecken räknas en gång per dag.
 */
export interface DayActivity {
  newWords: string[];
  reviewed: string[];
}

export type ActivityLog = Record<string, DayActivity>;

/**
 * Veckomålet: så här många nya tecken på sju dagar, sedan föreslås Repetera.
 * Lägre för Tecken med barn: föräldrar börjar med ett par ord och bygger på.
 */
export const WEEKLY_NEW_GOAL: Record<Track, number> = { teckensprak: 40, barn: 20 };

/** Så många dagar sparas i dagboken. */
const KEEP_DAYS = 60;

/** Dagens datum i lokal tid, ÅÅÅÅ-MM-DD (inte UTC, så att dagen byts vid midnatt här). */
export function localDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Datumet `days` dagar före `date`, i lokal tid. */
function daysBefore(date: Date, days: number): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - days, 12);
  return localDay(d);
}

/** För in ett svar i dagboken. `before` är ordets framsteg innan svaret. */
export function recordAnswer(log: ActivityLog, wordId: string, before: WordProgress | undefined, now: Date): ActivityLog {
  const isNew = !before || before.correct + before.incorrect === 0;
  const isReview = before?.level === 2;
  if (!isNew && !isReview) return log;

  const day = localDay(now);
  const entry = log[day] ?? { newWords: [], reviewed: [] };
  const list = isNew ? entry.newWords : entry.reviewed;
  if (list.includes(wordId)) return log;

  const updated: DayActivity = isNew
    ? { ...entry, newWords: [...entry.newWords, wordId] }
    : { ...entry, reviewed: [...entry.reviewed, wordId] };
  const oldest = daysBefore(now, KEEP_DAYS);
  const next: ActivityLog = {};
  for (const [d, a] of Object.entries(log)) if (d > oldest) next[d] = a;
  next[day] = updated;
  return next;
}

/**
 * De senaste sju dagarna, i dag inräknad: antal nya tecken och antal repetitioner.
 * Ett tecken som repeteras tre olika dagar ger tre repetitioner (det är utspridd repetition som hjälper minnet).
 */
export function lastSevenDays(log: ActivityLog, now: Date): { newWords: number; repetitions: number } {
  const from = daysBefore(now, 6);
  const to = localDay(now);
  let newWords = 0;
  let repetitions = 0;
  for (const [day, a] of Object.entries(log)) {
    if (day < from || day > to) continue;
    newWords += a.newWords.length;
    repetitions += a.reviewed.length;
  }
  return { newWords, repetitions };
}
