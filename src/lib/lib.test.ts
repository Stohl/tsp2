import { describe, expect, it } from 'vitest';
import { buildLibrary, relatedWords, variantsOf, withVariantsNotKnown } from '../data/load';
import type { RawWordRow } from '../data/format';
import type { Difficulty, Phrase } from '../data/types';
import { applyAnswer, learnAlong, markLearned, setLevel, EMPTY_PROGRESS, type WordProgress } from './learning';
import { buildAlphabetSession, buildPracticeSession, buildReviewSession, pickChoices, learningQueue } from './session';
import { buildSpellingSession, spellingChoices, SPELLING_RANGES, letterCount } from './spelling';
import { availablePhrases, buildSentenceSession, wordsThatUnlockMost } from './sentences';
import { searchWords } from './search';
import { completedLists, listStatus, nextLists } from './overview';
import { WEEKLY_NEW_GOAL } from './activity';
import { seededRng } from './random';
import { buildBlocks, buildRound, currentSign, gapCount, judgeGaps, parseGloss, spelledOut } from './signrow';
import { DISTRACTORS, blankCount, buildCloze, buildFormPool, matchTaggedWords, revealedCount, tokenize } from './cloze';

const NOW = new Date('2025-11-26T12:00:00Z');
const p = (over: Partial<WordProgress>): WordProgress => ({ ...EMPTY_PROGRESS, ...over });

function lib(
  rows: [string, string, number?][],
  lists: { id: string; priority: number; wordIds: string[]; difficulty?: Difficulty }[] = [],
) {
  const words: RawWordRow[] = rows.map(([id, word, group = 0]) => [id, word, '', 'slug', -1, [], group]);
  return buildLibrary(
    { subjects: [], wordClasses: [], words },
    lists.map((l) => ({ name: l.id, description: '', difficulty: 'nyborjare' as Difficulty, ...l })),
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

describe('nästa ordlistor', () => {
  const l = lib(
    [
      ['1', 'hus'],
      ['2', 'bil'],
      ['3', 'januari'],
      ['4', 'februari'],
      ['5', 'katt'],
    ],
    [
      { id: 'forsta', priority: 1, wordIds: ['1', '2'] },
      { id: 'manader', priority: 2, wordIds: ['3', '4'] },
      { id: 'djur', priority: 3, wordIds: ['5'] },
    ],
  );

  it('föreslår listor med ord man inte rört, i prioritetsordning, men hoppar över listor som väntar', () => {
    const progress = { '1': p({ level: 2 }), '2': p({ level: 1 }) };
    expect(nextLists(l, progress).map((x) => x.id)).toEqual(['manader', 'djur']);
    expect(nextLists(l, progress, 2, ['manader']).map((x) => x.id)).toEqual(['djur']);
  });
});

describe('Teckenspråk och Tecken med barn', () => {
  const l = lib(
    [
      ['1', 'äta'],
      ['2', 'mjölk'],
      ['3', 'hus'],
      ['4', 'januari'],
    ],
    [
      { id: 'barn_mat', priority: 0.1, wordIds: ['1', '2'], difficulty: 'barn' },
      { id: 'forsta', priority: 1, wordIds: ['3'] },
      { id: 'manader', priority: 2, wordIds: ['1', '4'] },
    ],
  );

  it('föreslår bara listor i den del man följer', () => {
    expect(nextLists(l, {}, 2, [], 'barn').map((x) => x.id)).toEqual(['barn_mat']);
    expect(nextLists(l, {}, 2, [], 'teckensprak').map((x) => x.id)).toEqual(['forsta', 'manader']);
  });

  it('tar slut när alla barnlistor är markerade, och framstegen följer med till Teckenspråk', () => {
    const progress = { '1': p({ level: 2 }), '2': p({ level: 1 }) };
    expect(nextLists(l, progress, 2, [], 'barn')).toEqual([]);
    expect(completedLists(l, { ...progress, '2': p({ level: 2 }) }, 'barn')).toEqual({ done: 1, total: 1 });
    // "äta" kan man redan, så Månader har bara januari kvar
    expect(listStatus(l.lists[2], progress)).toMatchObject({ learned: 1, unmarked: 1 });
  });

  it('har ett lägre veckomål för barndelen', () => {
    expect(WEEKLY_NEW_GOAL.barn).toBeLessThan(WEEKLY_NEW_GOAL.teckensprak);
  });
});

describe('handalfabetet', () => {
  // Bokstäverna känns igen på ämnet "Handalfabetet" i lexikonet
  const l = buildLibrary(
    {
      subjects: ['Handalfabetet', 'Annat'],
      wordClasses: [],
      words: [
        ['1', 'Ö', '', 'slug', -1, [0], 0],
        ['2', 'B', '', 'slug', -1, [0], 0],
        ['3', 'Å', '', 'slug', -1, [0], 0],
        ['4', 'A', '', 'slug', -1, [0], 0],
        ['5', 'I', '', 'slug', -1, [0], 9],
        ['6', 'i', '', 'slug', -1, [1], 9],
        ['7', 'hus', '', 'slug', -1, [1], 0],
      ],
    },
    [
      { id: 'abc', name: 'abc', description: '', difficulty: 'nyborjare', priority: 1, wordIds: ['1', '2', '3', '4', '5'] },
      { id: 'blandat', name: 'blandat', description: '', difficulty: 'nyborjare', priority: 2, wordIds: ['5', '6', '7'] },
    ],
  );

  it('har bokstäverna i svensk bokstavsordning, och övningen tar alla i slumpad ordning', () => {
    expect(l.alphabet.map((w) => w.word)).toEqual(['A', 'B', 'I', 'Å', 'Ö']);
    expect(
      buildAlphabetSession(l)
        .map((w) => w.word)
        .sort((a, b) => a.localeCompare(b, 'sv')),
    ).toEqual(['A', 'B', 'I', 'Å', 'Ö']);
  });

  it('tar bort bokstäverna ur ordlistorna, och listor som blir tomma', () => {
    expect(l.lists.map((x) => x.id)).toEqual(['blandat']);
    expect(l.listById.get('blandat')!.wordIds).toEqual(['6', '7']);
  });

  it('räknar inte bokstäver som varianter av andra ord', () => {
    const letterI = l.byId.get('5')!;
    const wordI = l.byId.get('6')!;
    expect(variantsOf(l, wordI).map((w) => w.id)).toEqual(['6']);
    expect(relatedWords(l, wordI)).toEqual([]);
    expect(variantsOf(l, letterI).map((w) => w.id)).toEqual(['5']);
    expect(relatedWords(l, letterI)).toEqual([]);
  });

  it('tar inte med bokstäver i vanliga omgångar', () => {
    const progress = { '5': p({ level: 1 }), '6': p({ level: 1 }), '2': p({ level: 2 }) };
    expect(learningQueue(l, progress).map((w) => w.id)).toEqual(['6']);
    const session = buildPracticeSession(l, progress, { reviewCount: 2, system: 'points', rng: () => 0.5 });
    expect(session.map((w) => w.id)).toEqual(['6']);
  });
});

describe('varianter', () => {
  const l = lib([
    ['1', 'hus'],
    ['2', 'hus'],
    ['3', 'hus'],
    ['4', 'bil', 7],
    ['5', 'bil', 7],
    ['6', 'båt'],
  ]);

  it('Kan tar med ordets varianter som inte redan är i Kan', () => {
    const progress = { '2': p({ level: 2 }), '3': p({ level: 1 }) };
    expect(withVariantsNotKnown(l, ['1'], progress).sort()).toEqual(['1', '3']);
    expect(withVariantsNotKnown(l, ['4', '6'], {}).sort()).toEqual(['4', '5', '6']);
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

  it('Repetera tar bara ord i Kan, de som inte övats på längst först', () => {
    const progress: Record<string, WordProgress> = {
      '1': p({ level: 1 }),
      '2': p({ level: 2, last: '2025-11-25T00:00:00Z' }),
      '3': p({ level: 2, last: '2025-10-01T00:00:00Z' }),
      '4': p({ level: 2 }),
      '5': p({ level: 2, last: '2025-11-27T00:00:00Z' }),
    };
    const s = buildReviewSession(l, progress, { system: 'points', size: 2, rng: seededRng(2) });
    const ids = s.map((w) => w.id).sort();
    expect(ids).not.toContain('1');
    expect(s).toHaveLength(2);
    // De två äldsta (aldrig övat och oktober) går före de nyligen övade, med slump bland de 4 äldsta
    for (const id of ids) expect(['2', '3', '4', '5']).toContain(id);
    const big = buildReviewSession(l, progress, { system: 'points', size: 10, rng: seededRng(2) });
    expect(big.map((w) => w.id).sort()).toEqual(['2', '3', '4', '5']);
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

describe('luckor i meningar', () => {
  const classes = ['substantiv', 'verb', 'adjektiv', 'pronomen', 'konjunktion', 'adverb', 'preposition'];
  const rows: [string, string, string][] = [
    ['00001', 'om', 'konjunktion'],
    ['00002', 'det', 'pronomen'],
    ['00003', 'vara', 'verb'],
    ['00004', 'kall', 'adjektiv'],
    ['00005', 'ute', 'adverb'],
    ['00006', 'bäst', 'adjektiv'],
    ['00007', 'ta på sig', 'verb'],
    ['00008', 'mössa', 'substantiv'],
    ['00009', 'jacka', 'substantiv'],
    ['00010', 'skola', 'substantiv'],
    ['00011', 'varm', 'adjektiv'],
    ['00012', 'åka', 'verb'],
    ['00013', 'kyrka', 'substantiv'],
    ['00014', 'jag', 'pronomen'],
    ['00015', 'Sverige', 'substantiv'],
  ];
  const words: RawWordRow[] = rows.map(([id, word, cls]) => [id, word, '', 'slug', classes.indexOf(cls), [], 0]);
  const l = buildLibrary({ subjects: [], wordClasses: classes, words }, []);
  const lookup = (id: string) => l.byId.get(id);
  const phrase = (id: string, text: string, ids: string[], mainWord = ''): Phrase => ({ id, text, video: '', level: 1, words: ids, mainWord });

  const main = phrase('1', 'Om det är kallt ute är det bäst att ta på sig mössan.', ['00001', '00002', '00003', '00004', '00005', '00006', '00007', '00008'], '00008');
  const others = [
    phrase('2', 'Jag har en röd jackan på mig.', ['00014', '00009']),
    phrase('3', 'Jag åkte till skolan när det var varmt.', ['00014', '00012', '00010', '00011']),
    phrase('4', 'Jag var i kyrkan i Sverige.', ['00014', '00013', '00015']),
  ];

  it('delar meningen utan att tappa något', () => {
    const tokens = tokenize(main.text);
    expect(tokens.map((t) => t.text).join('')).toBe(main.text);
    expect(tokens.filter((t) => t.word)).toHaveLength(13);
  });

  it('hittar böjda former och uttryck med flera ord', () => {
    const tokens = tokenize('Jag åkte till kyrkan och tog på mig mössan.');
    matchTaggedWords(tokens, ['00012', '00013', '00008', '00014'], lookup);
    const found = Object.fromEntries(tokens.filter((t) => t.wordId).map((t) => [t.text, t.wordId]));
    expect(found).toEqual({ Jag: '00014', åkte: '00012', kyrkan: '00013', mössan: '00008' });

    const t2 = tokenize(main.text);
    matchTaggedWords(t2, main.words, lookup);
    expect(t2.filter((t) => t.wordId === '00007').map((t) => t.text)).toEqual(['ta', 'på', 'sig']);
  });

  it('väljer huvudordet och innehållsord som luckor, i meningens ordning', () => {
    const pool = buildFormPool([main, ...others], lookup);
    for (let seed = 1; seed <= 20; seed++) {
      const c = buildCloze(main, lookup, pool, new Set(rows.map((r) => r[0])), seededRng(seed))!;
      const answers = c.blanks.map((b) => b.answer);
      expect(answers).toContain('mössan');
      expect(c.blanks.length).toBe(4);
      // "är" och "det" står två gånger och får inte bli luckor
      expect(answers).not.toContain('är');
      expect(answers).not.toContain('det');
      expect([...c.blanks].sort((a, b) => a.token - b.token)).toEqual(c.blanks);
    }
  });

  it('tar felaktiga brickor som inte står i meningen, helst med samma ändelse', () => {
    const pool = buildFormPool([main, ...others], lookup);
    const c = buildCloze(main, lookup, pool, new Set(rows.map((r) => r[0])), seededRng(3))!;
    const distractors = c.chips.filter((chip) => !c.blanks.some((b) => b.answer === chip));
    expect(distractors).toHaveLength(DISTRACTORS);
    const sentenceWords = new Set(tokenize(main.text).filter((t) => t.word).map((t) => t.text.toLowerCase()));
    for (const d of distractors) expect(sentenceWords.has(d)).toBe(false);
    // substantivet "mössan" får "jackan", "skolan" eller "kyrkan" som alternativ, inte grundformen
    expect(distractors.some((d) => ['jackan', 'skolan', 'kyrkan'].includes(d))).toBe(true);
    expect(c.chips).not.toContain('Sverige'.toLowerCase());
  });

  it('visar småorden först som ledtråd, och en tredjedel per tryck', () => {
    const pool = buildFormPool([main, ...others], lookup);
    const c = buildCloze(main, lookup, pool, new Set(), seededRng(5))!;
    const firstHint = c.tokens[c.hintOrder[0]].text.toLowerCase();
    expect(['om', 'det', 'är', 'att', 'på', 'sig']).toContain(firstHint);
    expect(c.hintOrder.some((i) => c.blanks.some((b) => b.token === i))).toBe(false);
    expect([0, 1, 2, 3].map((s) => revealedCount(9, s))).toEqual([0, 3, 6, 9]);
    expect([0, 1, 2, 3].map((s) => revealedCount(10, s))).toEqual([0, 4, 7, 10]);
  });

  it('ger fler luckor i längre meningar', () => {
    expect([3, 5, 6, 10, 11, 20].map(blankCount)).toEqual([2, 2, 3, 3, 4, 4]);
  });
});

describe('tecken för tecken', () => {
  it('tolkar korpusens glosor till vanlig svenska', () => {
    expect(parseGloss('VARG')).toEqual({ kind: 'word', text: 'VARG' });
    expect(parseGloss('FÅR(V)^POJKE')).toEqual({ kind: 'word', text: 'FÅR + POJKE' });
    expect(parseGloss('LÅTA-VARA')).toEqual({ kind: 'word', text: 'LÅTA VARA' });
    expect(parseGloss('PEK')).toEqual({ kind: 'point', text: '(pekar)' });
    expect(parseGloss('POSS')).toEqual({ kind: 'point', text: '(pekar)' });
    expect(parseGloss('PRO1')).toEqual({ kind: 'point', text: '(pekar)' });
    expect(parseGloss('BY@b')).toEqual({ kind: 'spell', text: 'BY' });
    expect(parseGloss('USA@b@en')).toEqual({ kind: 'spell', text: 'USA' });
    expect(parseGloss('GREPP(QQ)+HANTERA@p')).toEqual({ kind: 'depict', text: '(beskriver)' });
    expect(parseGloss('GLOSA:(?)')?.kind).toBe('unclear');
    expect(parseGloss('mtyp:men')).toBeNull();
    expect(spelledOut('BY')).toBe('B-Y');
    expect(parseGloss('FUT-NEG')).toMatchObject({ kind: 'word', text: 'SKA INTE', gloss: 'FUT-NEG', ids: ['00164'] });
    expect(parseGloss('VETA-INTE(5b)')).toMatchObject({ text: 'VET INTE', gloss: 'VETA-INTE' });
    expect(parseGloss('PERF')).toMatchObject({ text: 'HAR GJORT' });
  });

  const classes = ['substantiv', 'verb'];
  const rows: RawWordRow[] = [
    ['00001', 'varg', '', 'slug', 0, [], 0],
    ['00002', 'varg', '', 'slug', 0, [], 0],
    ['00003', 'gräs', '', 'slug', 0, [], 0],
    ['00004', 'morgon', '', 'slug', 0, [], 0],
    ['00005', 'äta', '', 'slug', 1, [], 0],
    ['00006', 'en', '', 'slug', 0, [], 0],
  ];
  const l = buildLibrary({ subjects: [], wordClasses: classes, words: rows }, []);
  const transcript = {
    tiers: ['Glosa_DH S1', 'Översättning S1'],
    annotations: [
      { tier: 1, start: 1, end: 6, text: 'En morgon åt vargen gräs.' },
      { tier: 0, start: 1.1, end: 1.3, text: 'EN' },
      { tier: 0, start: 1.5, end: 2, text: 'MORGON' },
      { tier: 0, start: 2.2, end: 2.6, text: 'VARG' },
      { tier: 0, start: 2.8, end: 3, text: 'PEK' },
      { tier: 0, start: 3.2, end: 3.5, text: 'ÄTA' },
      { tier: 0, start: 3.7, end: 4, text: 'GRÄS' },
      { tier: 0, start: 4.2, end: 4.4, text: 'BY@b' },
      { tier: 1, start: 7, end: 7.5, text: 'Ja.' },
    ],
  };
  const blocks = buildBlocks(transcript, { words: ['00002'] }, (t) => l.variantsByText.get(t));

  it('delar i block per översättning och hoppar över korta repliker', () => {
    expect(blocks).toHaveLength(1);
    expect(blocks[0].signs.map((s) => s.text)).toEqual(['EN', 'MORGON', 'VARG', '(pekar)', 'ÄTA', 'GRÄS', 'BY']);
    // VARG har två varianter i lexikonet; berättelsen använder 00002
    expect(blocks[0].signs[2].wordId).toBe('00002');
    // Småord och pekningar blir inte luckor
    expect(blocks[0].signs.filter((s) => s.askable).map((s) => s.text)).toEqual(['MORGON', 'VARG', 'ÄTA', 'GRÄS']);
  });

  it('väljer luckor bland innehållsorden, helst ord man övar på, och inte bredvid varandra', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = buildRound(blocks, 0, new Set(['00005']), seededRng(seed));
      // fem ord (EN MORGON VARG ÄTA GRÄS) ger två luckor; pekning och bokstavering räknas inte
      expect(r.gaps).toHaveLength(2);
      expect(r.gaps.map((g) => g.answer)).toContain('ÄTA');
      for (const g of r.gaps) expect(r.chips).toContain(g.answer);
      expect([...r.gaps].sort((a, b) => a.sign - b.sign)).toEqual(r.gaps);
      expect(r.gaps[1].sign - r.gaps[0].sign).toBeGreaterThan(1);
    }
    expect([1, 2, 3, 4, 5, 6, 9, 10].map(gapCount)).toEqual([1, 1, 2, 2, 2, 3, 3, 4]);
  });

  it('känner igen förväxlade och felplacerade ord', () => {
    const gaps = [
      { sign: 1, answer: 'VIDEO' },
      { sign: 2, answer: 'FILM' },
      { sign: 4, answer: 'KOPIERA' },
    ];
    expect(judgeGaps(gaps, ['FILM', 'VIDEO', 'KOPIERA'])).toEqual(['swapped', 'swapped', 'right']);
    expect(judgeGaps(gaps, ['FILM', 'GRÄS', 'KOPIERA'])).toEqual(['misplaced', 'wrong', 'right']);
    expect(judgeGaps(gaps, ['GRÄS', 'FILM', 'KOPIERA'])).toEqual(['wrong', 'right', 'right']);
  });

  it('visar det senast påbörjade tecknet som nu', () => {
    expect(currentSign(blocks[0], 2.3)).toBe(2);
    expect(currentSign(blocks[0], 2.7)).toBe(2);
    expect(currentSign(blocks[0], 0.5)).toBe(-1);
  });
});
