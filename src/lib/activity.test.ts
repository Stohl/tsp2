import { describe, expect, it } from 'vitest';
import { lastSevenDays, localDay, recordAnswer, type ActivityLog } from './activity';
import { EMPTY_PROGRESS, type WordProgress } from './learning';

const p = (o: Partial<WordProgress>): WordProgress => ({ ...EMPTY_PROGRESS, ...o });
const at = (iso: string) => new Date(`${iso}T12:00:00`);

describe('dagboken', () => {
  it('räknar ett tecken som nytt första gången man svarar på det, och bara en gång per dag', () => {
    let log: ActivityLog = {};
    log = recordAnswer(log, 'a', undefined, at('2026-12-16'));
    log = recordAnswer(log, 'a', undefined, at('2026-12-16'));
    log = recordAnswer(log, 'b', p({ level: 1 }), at('2026-12-16'));
    expect(log['2026-12-16']).toEqual({ newWords: ['a', 'b'], reviewed: [] });
  });

  it('räknar svar på tecken i Kan som repetition, men inte tecken man redan har börjat på i Lär mig', () => {
    let log: ActivityLog = {};
    log = recordAnswer(log, 'a', p({ level: 2, correct: 5 }), at('2026-12-16'));
    log = recordAnswer(log, 'b', p({ level: 1, correct: 2, incorrect: 1 }), at('2026-12-16'));
    expect(log['2026-12-16']).toEqual({ newWords: [], reviewed: ['a'] });
  });

  it('summerar de senaste sju dagarna, där samma tecken olika dagar ger flera repetitioner', () => {
    const known = p({ level: 2, correct: 5 });
    let log: ActivityLog = {};
    log = recordAnswer(log, 'gammal', undefined, at('2026-12-09')); // åtta dagar sedan: räknas inte
    log = recordAnswer(log, 'x', undefined, at('2026-12-10'));
    log = recordAnswer(log, 'k', known, at('2026-12-10'));
    log = recordAnswer(log, 'k', known, at('2026-12-14'));
    log = recordAnswer(log, 'y', undefined, at('2026-12-16'));
    expect(lastSevenDays(log, at('2026-12-16'))).toEqual({ newWords: 2, repetitions: 2 });
  });

  it('sparar inte dagar som är äldre än 60 dagar', () => {
    let log: ActivityLog = {};
    log = recordAnswer(log, 'a', undefined, at('2026-09-01'));
    log = recordAnswer(log, 'b', undefined, at('2026-12-16'));
    expect(Object.keys(log)).toEqual(['2026-12-16']);
  });

  it('använder lokal tid för datumet', () => {
    expect(localDay(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05');
  });
});
