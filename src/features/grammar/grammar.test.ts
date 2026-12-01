import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildLibrary } from '../../data/load';
import type { DetailsFile, KorpusFile, KorpusIndexFile, ListsFile, PhrasesFile, WordsFile } from '../../data/format';
import type { Phrase } from '../../data/types';
import { seededRng } from '../../lib/random';
import { CLIPS } from './clips';
import { CHAPTERS, LESSONS } from './content';
import {
  acceptedOrder,
  buildQuestions,
  buildTask,
  isEasyPhrase,
  isSingleSentence,
  numberSigns,
  numberValue,
  PLAIN_NUMBERS,
  phraseCategory,
  sameOrder,
  scramble,
  usableForm,
  type ExerciseContext,
} from './exercises';
import type { Example, SignRef, Task } from './types';

// Testerna läser appens riktiga datafiler, så att varje tecken, mening och klipp i lektionerna finns på riktigt.
const data = (path: string) => JSON.parse(readFileSync(resolve(__dirname, '../../../public/data', path), 'utf8'));
const lib = buildLibrary(data('words.json') as WordsFile, data('lists.json') as ListsFile);
const phrases: Phrase[] = (data('phrases.json') as PhrasesFile).map(([id, text, video, level, words, mainWord]) => ({
  id,
  text,
  video,
  level,
  words,
  mainWord,
}));
const korpus = data('korpus/index.json') as KorpusIndexFile;
const details = (id: string) => (data(`details/${id.slice(0, 2)}.json`) as DetailsFile)[id] ?? {};

function signsIn(example: Example): SignRef[] {
  if (example.type === 'sign') return [{ id: example.id, gloss: example.gloss }];
  if (example.type === 'sequence') return example.signs;
  return [];
}

function signsInTask(task: Task): string[] {
  switch (task.type) {
    case 'signMeaning':
      return task.pool.map((p) => p.id);
    case 'sequence':
      return task.items.flatMap((i) => i.signs.map((s) => s.id));
    case 'order':
      return task.items.flatMap((i) => i.signs.map((s) => s.id));
    case 'classify':
      return task.items.flatMap((i) => ('id' in i ? [i.id] : []));
    case 'form':
      return task.pool;
    default:
      return [];
  }
}

const allExamples = LESSONS.flatMap((l) => l.sections.flatMap((s) => s.examples ?? []));
const allTasks = LESSONS.flatMap((l) => l.exercise?.tasks ?? []);

describe('grammatikens innehåll', () => {
  it('har unika lektioner i kända kapitel', () => {
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const l of LESSONS) expect(CHAPTERS.map((c) => c.id)).toContain(l.chapter);
    for (const c of CHAPTERS) expect(LESSONS.some((l) => l.chapter === c.id)).toBe(true);
  });

  it('använder bara tecken som finns i lexikonet och inte är bokstäver', () => {
    const ids = [...allExamples.flatMap((e) => signsIn(e).map((s) => s.id)), ...allTasks.flatMap(signsInTask)];
    const missing = ids.filter((id) => !lib.byId.has(id));
    expect(missing).toEqual([]);
    expect(ids.filter((id) => lib.letterIds.has(id))).toEqual([]);
  });

  it('hittar varje exempelmening bland ordets exempel, med video', () => {
    const sentences = allExamples.filter((e): e is Extract<Example, { type: 'sentence' }> => e.type === 'sentence');
    for (const s of sentences) {
      const found = (details(s.word).e ?? []).find(([phraseId]) => phraseId === s.phrase);
      expect(found, `${s.word}/${s.phrase}`).toBeDefined();
      expect(found![2], `${s.word}/${s.phrase} saknar video`).not.toBe('');
    }
  });

  it('har klipp ur berättelser med en video, som stämmer med korpusens översättningar', () => {
    const used = new Set([
      ...allExamples.flatMap((e) => (e.type === 'clip' ? [e.clip] : [])),
      ...allTasks.flatMap((t) => (t.type === 'classify' ? t.items.flatMap((i) => ('clip' in i ? [i.clip] : [])) : [])),
    ]);
    for (const id of used) expect(CLIPS[id], id).toBeDefined();
    for (const [id, clip] of Object.entries(CLIPS)) {
      const story = korpus.find((s) => s.id === clip.story);
      expect(story, id).toBeDefined();
      expect(story!.videos.length, `${id}: en kameravinkel`).toBe(1);
      expect(clip.end).toBeGreaterThan(clip.start);
      expect(clip.end - clip.start).toBeLessThan(9);
      const f = data(`korpus/${clip.story}.json`) as KorpusFile;
      const line = f.a.find(
        ([tier, start, end]) =>
          f.t[tier].startsWith('Översättning') && Math.abs(start - clip.start) < 0.02 && Math.abs(end - clip.end) < 0.02,
      );
      expect(line, `${id}: ingen översättningsrad med samma tider`).toBeDefined();
    }
  });

  it('har siffertecken 1–5 i varje ämne i sifferövningen', () => {
    for (const task of allTasks) {
      if (task.type !== 'count') continue;
      for (const [name] of task.subjects) {
        expect(lib.subjects.indexOf(name), name).toBeGreaterThanOrEqual(0);
        expect(numberSigns(lib, name).length, name).toBeGreaterThan(0);
      }
    }
    for (const [id, value] of PLAIN_NUMBERS) expect(numberValue(lib.byId.get(id)!.word), id).toBe(value);
  });

  it('läser talet ur siffertecknens ord', () => {
    expect(numberValue('fem kronor')).toBe(5);
    expect(numberValue('tredje plats')).toBe(3);
    expect(numberValue('för ett år sedan')).toBe(1);
    expect(numberValue('andra våningen')).toBe(2);
    expect(numberValue('klockan elva')).toBeNull();
    expect(numberValue('sex kronor')).toBeNull();
    expect(numberValue('ungefär klockan ett')).toBeNull();
    expect(numberValue('var tredje vecka')).toBeNull();
    expect(numberValue('vart femte år')).toBeNull();
    expect(numberValue('kvart i')).toBeNull();
  });

  it('har formbeskrivningar för alla tecken i handformsövningen', () => {
    for (const task of allTasks) {
      if (task.type !== 'form') continue;
      const forms = task.pool.map((id) => details(id).f);
      expect(forms.filter((f) => !usableForm(f))).toEqual([]);
      expect(new Set(forms).size).toBe(forms.length);
    }
  });

  it('har svarsalternativ i klassningsövningarna som täcker alla svar', () => {
    for (const task of allTasks) {
      if (task.type !== 'classify') continue;
      for (const item of task.items) expect(task.options).toContain(item.answer);
    }
  });
});

describe('grammatikens övningar', () => {
  const forms = new Map<string, string>();
  for (const task of allTasks) {
    if (task.type !== 'form') continue;
    for (const id of task.pool) {
      const f = details(id).f;
      if (usableForm(f)) forms.set(id, f);
    }
  }

  it('bygger frågor till varje lektion med övning, med rätt svar bland alternativen', () => {
    for (const seed of [1, 2, 3]) {
      for (const lesson of LESSONS) {
        if (!lesson.exercise) continue;
        const ctx: ExerciseContext = { lib, phrases, forms, rng: seededRng(seed) };
        const questions = buildQuestions(lesson.exercise.tasks, ctx);
        const expected = lesson.exercise.tasks.reduce((n, t) => n + t.count + (t.type === 'count' ? t.plain : 0), 0);
        expect(questions.length, lesson.id).toBe(expected);
        for (const q of questions) {
          if (q.kind === 'order') {
            expect(acceptedOrder(q.tiles, q.signs, q.also), `${lesson.id}: brickorna ligger redan rätt`).toBe(false);
            for (const alt of q.also ?? [])
              expect([...alt].map((s) => s.gloss).sort()).toEqual([...q.signs].map((s) => s.gloss).sort());
            expect([...q.tiles].map((s) => s.gloss).sort()).toEqual([...q.signs].map((s) => s.gloss).sort());
            continue;
          }
          expect(q.options, `${lesson.id}: ${q.label}`).toContain(q.answer);
          expect(new Set(q.options).size, `${lesson.id}: dubbla alternativ`).toBe(q.options.length);
          expect(q.options.length).toBeGreaterThanOrEqual(2);
        }
      }
    }
  });

  it('frågar inte om samma sak två gånger i en del', () => {
    for (const lesson of LESSONS) {
      for (const task of lesson.exercise?.tasks ?? []) {
        const qs = buildTask(task, { lib, phrases, forms, rng: seededRng(7) });
        const keys = qs.map((q) => (q.kind === 'sign' ? q.wordId : q.label));
        expect(new Set(keys).size, `${lesson.id}/${task.type}`).toBe(keys.length);
      }
    }
  });

  it('godtar andra ordningar när övningen säger att de också är rätt', () => {
    const [a, b, c] = [
      { id: '1', gloss: 'PAPPA' },
      { id: '2', gloss: 'BADA' },
      { id: '3', gloss: 'TÄNKER-INTE' },
    ];
    expect(acceptedOrder([a, b, c], [a, b, c])).toBe(true);
    expect(acceptedOrder([a, c, b], [a, b, c])).toBe(false);
    expect(acceptedOrder([a, c, b], [a, b, c], [[a, c, b]])).toBe(true);
    for (let seed = 0; seed < 20; seed++)
      expect(acceptedOrder(scramble([a, b, c], seededRng(seed), [[a, c, b]]), [a, b, c], [[a, c, b]])).toBe(false);
  });

  it('blandar brickorna så att de aldrig ligger rätt från början', () => {
    const signs = [
      { id: '1', gloss: 'A' },
      { id: '2', gloss: 'B' },
    ];
    for (let seed = 0; seed < 20; seed++) expect(sameOrder(scramble(signs, seededRng(seed)), signs)).toBe(false);
  });
});

describe('meningar ur lexikonet', () => {
  it('känner igen enkla meningar', () => {
    expect(isSingleSentence('Sven kan inte simma.')).toBe(true);
    expect(isSingleSentence('Vad heter du?')).toBe(true);
    expect(isSingleSentence('Vad hände? Jo, vargen åt upp fåren.')).toBe(false);
    expect(isSingleSentence('Jag vill inte gå/åka hem nu.')).toBe(false);
    expect(isSingleSentence('- Du har inte betalat? - Jo!')).toBe(false);
  });

  it('delar in meningar i nekade och satstyper', () => {
    expect(phraseCategory('negation', 'Sven kan inte simma.')).toBe('Nekad');
    expect(phraseCategory('negation', 'Jag har aldrig varit i Japan.')).toBe('Nekad');
    expect(phraseCategory('negation', 'Min kompis kommer alltid sent.')).toBe('Inte nekad');
    expect(phraseCategory('sentenceType', 'Vem har tagit mina strumpor?')).toBe('Frågeordsfråga');
    expect(phraseCategory('sentenceType', 'Hur kom du hit?')).toBe('Frågeordsfråga');
    expect(phraseCategory('sentenceType', 'Ska du spela golf idag?')).toBe('Ja/nej-fråga');
    expect(phraseCategory('sentenceType', 'Min kompis kommer alltid sent.')).toBe('Påstående');
    expect(phraseCategory('sentenceType', 'Hjälp mig!')).toBeNull();
    expect(phraseCategory('question', 'Var bor du?')).toBe('Fråga');
    expect(phraseCategory('question', 'Kommer hen imorgon?')).toBe('Fråga');
    expect(phraseCategory('question', 'Jag är färdig nu.')).toBe('Påstående');
  });

  it('har tillräckligt med korta, lätta meningar för nybörjarövningen', () => {
    const counts = new Map<string, number>();
    for (const p of phrases) {
      const c = p.video && isEasyPhrase(p) ? phraseCategory('question', p.text) : null;
      if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    expect(counts.get('Fråga')).toBeGreaterThan(30);
    expect(counts.get('Påstående')).toBeGreaterThan(30);
  });

  it('har tillräckligt med meningar i varje kategori', () => {
    for (const kind of ['negation', 'question', 'sentenceType'] as const) {
      const counts = new Map<string, number>();
      for (const p of phrases) {
        const c = p.video ? phraseCategory(kind, p.text) : null;
        if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
      }
      for (const n of counts.values()) expect(n).toBeGreaterThan(30);
    }
  });
});
