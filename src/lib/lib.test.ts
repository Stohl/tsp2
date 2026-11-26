import { describe, expect, it } from 'vitest';
import { buildLibrary } from '../data/load';
import type { RawWordRow } from '../data/format';
import type { Phrase } from '../data/types';
import { applyAnswer, learnAlong, markLearned, setLevel, EMPTY_PROGRESS, type WordProgress } from './learning';
import { buildPracticeSession, pickChoices, learningQueue } from './session';
import { buildSpellingSession, spellingChoices, SPELLING_RANGES, letterCount } from './spelling';
import { availablePhrases, buildSentenceSession, wordsThatUnlockMost } from './sentences';
import { searchWords } from './search';
import { seededRng } from './random';

const NOW = new Date('2025-11-26T12:00:00Z');
const p = (over: Partial<WordProgress>): WordProgress => ({ ...EMPTY_PROGRESS, ...over });

function lib(rows: [string, string, number?][], lists: { id: string; priority: number; wordIds: string[] }[] = []) {
  const words: RawWordRow[] = rows.map(([id, word, group = 0]) => [id, word, '', 'slug', -1, [], group]);
  return buildLibrary(
    { subjects: [], wordClasses: [], words },
    lists.map((l) => ({ ...l, name: l.id, description: '', difficulty: 'nyborjare' })),
  );
}

describe('poängsystemet', () => {
  it('ger +1 för rätt och −1 för fel, aldrig under 0', () => {
    expect(applyAnswer(p({ level: 1, points: 2 }), true, 'points', NOW).progress.points).toBe(3);
    expect(applyAnswer(p({ level: 1, points: 2 }), false, 'points', NOW).progress.points).toBe(1);
    expect(applyAnswer(p({ level: 1, points: 0 }), false, 'points', NOW).progress.points).toBe(0);
  });

  it('gör ordet lärt vid 5 poäng', () => {
    const r = applyAnswer(p({ level: 1, points: 4 }), true, 'points', NOW);
    expect(r.progress.level).toBe(2);
    expect(r.becameLearned).toBe(true);
  });

  it('flyttar tillbaka ett lärt ord som faller till 3 poäng', () => {
    const once = applyAnswer(p({ level: 2, points: 5 }), false, 'points', NOW).progress;
    expect(once).toMatchObject({ level: 2, points: 4 });
    const twice = applyAnswer(once, false, 'points', NOW).progress;
    expect(twice).toMatchObject({ level: 1, points: 3 });
  });

  it('flyttar ett omarkerat ord som övas till Att lära mig', () => {
    expect(applyAnswer(undefined, false, 'points', NOW).progress.level).toBe(1);
  });

  it('räknar rätt/fel och sparar tiden', () => {
    const r = applyAnswer(p({ level: 1, correct: 2, incorrect: 1 }), false, 'points', NOW).progress;
    expect(r).toMatchObject({ correct: 2, incorrect: 2, last: NOW.toISOString() });
  });
});

describe('Kör så det ryker', () => {
  it('rätt = lärd direkt, fel = Att lära mig', () => {
    expect(applyAnswer(p({ level: 1, points: 0 }), true, 'turbo', NOW).progress).toMatchObject({ level: 2, points: 5 });
    expect(applyAnswer(p({ level: 2, points: 5 }), false, 'turbo', NOW).progress).toMatchObject({ level: 1, points: 0 });
  });
});

describe('repetition med intervall', () => {
  it('ger nytt lärt ord ett intervall på en dag och ökar vid rätt svar', () => {
    const learned = applyAnswer(p({ level: 1, points: 4 }), true, 'spaced', NOW).progress;
    expect(learned.interval).toBe(1);
    const again = applyAnswer(learned, true, 'spaced', NOW).progress;
    expect(again.interval).toBe(3);
    const wrong = applyAnswer(again, false, 'spaced', NOW).progress;
    expect(wrong.interval).toBe(1);
  });
});

describe('manuella ändringar', () => {
  it('lärd ger 5 poäng, från lärd till omarkerad nollställer', () => {
    expect(setLevel(p({ level: 1, points: 2 }), 2).points).toBe(5);
    expect(setLevel(p({ level: 2, points: 5 }), 0).points).toBe(0);
    expect(setLevel(p({ level: 2, points: 5 }), 1, 3)).toMatchObject({ level: 1, points: 3 });
  });

  it('Placera i lärda ord räknas som rätt', () => {
    expect(markLearned(p({ level: 1, correct: 1 }), 'points', NOW)).toMatchObject({ level: 2, points: 5, correct: 2 });
    expect(learnAlong(undefined, 'points', NOW)).toMatchObject({ level: 2, points: 5 });
  });
});

describe('omgångar', () => {
  const l = lib(
    [
      ['1', 'a'],
      ['2', 'b'],
      ['3', 'c'],
      ['4', 'd'],
      ['5', 'e'],
      ['6', 'f'],
      ['7', 'g', 9],
      ['8', 'g2', 9],
      ['9', 'h'],
      ['10', 'h'],
    ],
    [{ id: 'l', priority: 1, wordIds: ['3', '2', '1'] }],
  );

  it('övar senast övade ord först, sedan i ordlistornas ordning', () => {
    const progress = {
      '1': p({ level: 1 }),
      '2': p({ level: 1 }),
      '3': p({ level: 1 }),
      '4': p({ level: 1, last: '2025-11-20T00:00:00Z' }),
    };
    expect(learningQueue(l, progress).map((w) => w.id)).toEqual(['4', '1', '2', '3']);
  });

  it('blandar ord att lära mig med lärda ord och tar bara ett ord per betydelse', () => {
    const progress: Record<string, WordProgress> = {
      '1': p({ level: 1 }),
      '2': p({ level: 1 }),
      '7': p({ level: 1 }),
      '8': p({ level: 1 }),
      '9': p({ level: 2 }),
      '10': p({ level: 2 }),
      '5': p({ level: 2 }),
    };
    const s = buildPracticeSession(l, progress, { reviewCount: 2, system: 'points', size: 10, rng: seededRng(1), now: NOW });
    const ids = s.map((w) => w.id).sort();
    // 7 och 8 har samma betydelse, 9 och 10 samma ordtext
    expect(ids.filter((id) => id === '7' || id === '8')).toHaveLength(1);
    expect(ids.filter((id) => id === '9' || id === '10')).toHaveLength(1);
    expect(ids).toContain('1');
    expect(ids).toContain('5');
    expect(s).toHaveLength(5);
  });

  it('svarsalternativen har olika ordtext', () => {
    const correct = l.byId.get('9')!;
    const choices = pickChoices(correct, l.words, l.words, seededRng(3));
    expect(choices).toHaveLength(4);
    expect(new Set(choices.map((c) => c.word)).size).toBe(4);
    expect(choices.filter((c) => c.word === 'h')).toHaveLength(1);
  });
});

describe('bokstavering', () => {
  const l = lib([
    ['1', 'bmw'],
    ['2', 'bil'],
    ['3', 'bok'],
    ['4', 'ica'],
    ['5', 'tv'],
    ['6', 'abba'],
    ['7', 'ikea'],
    ['8', 'saab'],
    ['9', 'volvo'],
    ['10', 'sl'],
    ['11', 'sj'],
  ]);
  it('räknar bokstäver utan mellanslag', () => expect(letterCount('A B-C')).toBe(3));
  it('väljer ord med rätt längd', () => {
    const s = buildSpellingSession(l.words, SPELLING_RANGES[0], seededRng(2));
    expect(s.every((w) => w.word.length <= 3)).toBe(true);
  });
  it('ger åtta olika alternativ med det rätta ordet', () => {
    const c = spellingChoices(l.byId.get('1')!, l.words, seededRng(5));
    expect(c).toHaveLength(8);
    expect(new Set(c.map((w) => w.word)).size).toBe(8);
    expect(c.some((w) => w.id === '1')).toBe(true);
  });
});

describe('meningar', () => {
  const phrase = (id: string, words: string[], level = 1): Phrase => ({ id, text: id, video: '', level, words, mainWord: words[0] });
  const phrases = [phrase('p1', ['a', 'b']), phrase('p2', ['a', 'c']), phrase('p3', ['a', 'c', 'd']), phrase('p4', ['c', 'b'], 0), phrase('p5', [])];
  const learned = new Set(['a', 'b']);

  it('är tillgänglig när alla ord är lärda', () => {
    expect(availablePhrases(phrases, learned).map((x) => x.id)).toEqual(['p1']);
  });

  it('föreslår ord som låser upp flest meningar med nivå', () => {
    expect(wordsThatUnlockMost(phrases, learned)).toEqual([{ wordId: 'c', count: 1 }]);
  });

  it('prioriterar meningar man svarat fel på', () => {
    const many = Array.from({ length: 20 }, (_, i) => phrase(`m${i}`, ['a']));
    const results: Record<string, boolean> = {};
    many.slice(0, 10).forEach((m) => (results[m.id] = false));
    many.slice(10, 15).forEach((m) => (results[m.id] = true));
    const s = buildSentenceSession(many, results, seededRng(4));
    expect(s).toHaveLength(10);
    expect(s.filter((m) => results[m.id] === false)).toHaveLength(7);
    expect(s.filter((m) => results[m.id] === true)).toHaveLength(3);
  });
});

describe('sök', () => {
  const l = lib([
    ['1', 'hundgård'],
    ['2', 'hund'],
    ['3', 'stor hund'],
    ['4', 'varghund'],
    ['5', 'katt'],
  ]);
  it('sorterar exakt träff först, sedan början av ordet', () => {
    expect(searchWords(l.words, 'Hund').map((w) => w.id)).toEqual(['2', '1', '3', '4']);
  });
  it('kräver minst två bokstäver', () => expect(searchWords(l.words, 'h')).toEqual([]));
});
