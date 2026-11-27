/**
 * Bygger appens kompakta datafiler från originaldatan (gamla TSP Skolan-repot).
 *
 *   npm run data -- /sökväg/till/gamla/tsp-skolan
 *
 * Källa:  <gamla repot>/public/{ord_database,fras_database,korpus_index}.json,
 *         <gamla repot>/public/korpus/*.json och <gamla repot>/src/types/wordLists.ts
 * Mål:    public/data/
 *
 * Formatet beskrivs i src/data/format.ts. Skriptet behöver bara köras när källdatan ändras.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  RawWordRow,
  RawPhraseRow,
  WordsFile,
  PhrasesFile,
  DetailsFile,
  ListsFile,
  KorpusIndexFile,
  KorpusFile,
  Difficulty,
} from '../src/data/format';

const sourceRoot = resolve(process.argv[2] ?? '../src/tsp-skolan');
const pub = join(sourceRoot, 'public');
const out = resolve('public/data');

if (!existsSync(join(pub, 'ord_database.json'))) {
  console.error(`Hittar inte ord_database.json under ${pub}`);
  process.exit(1);
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8')) as T;
const writeJson = (path: string, data: unknown) => {
  writeFileSync(path, JSON.stringify(data));
  const kb = Math.round(readFileSync(path).length / 1024);
  console.log(`  ${path.replace(out, 'public/data')}  ${kb} KB`);
};

// ---------------------------------------------------------------- Källtyper

interface SourceWord {
  id: string;
  ord: string;
  beskrivning?: string;
  formbeskrivning?: string;
  ämne?: string[];
  url?: string;
  video_url: string;
  ordklass?: string | null;
  kommentar?: string[];
  samma_betydelse?: string[];
  alternativa_betydelser?: string[];
  förekomster?: Record<string, string>;
  exempel?: { primära?: { id: string; text: string }[]; sekundära?: { id: string; text: string }[] };
}
interface SourcePhrase {
  id: string;
  fras: string;
  ord_id?: string;
  video_url: string;
  meningsnivå?: string;
}
interface SourceKorpusIndex {
  files: {
    filename: string;
    title: string;
    video_url: string;
    json_file: string;
    s: number;
    gloss_ids: string[];
  }[];
}
interface SourceKorpusFile {
  media_descriptors?: { media_url: string }[];
  tiers: { name: string }[];
  annotations: Record<string, { start_time: number; end_time: number; value: string; tier_name: string }[]>;
}

// ---------------------------------------------------------------- Ord

console.log('Läser källdata från', sourceRoot);
const sourceWords = readJson<Record<string, SourceWord>>(join(pub, 'ord_database.json'));
const wordIds = Object.keys(sourceWords).sort();

// Videoadresser har nästan alltid formen /movies/<två första siffrorna>/<slug>-<id>-tecken.mp4?v=<datum>.
// Vi sparar bara slug + datum och bygger ihop adressen i appen.
const DEFAULT_VIDEO_VERSION = '2023-01-01';
const WORD_VIDEO = /^\/movies\/(\d+)\/(.+)-(\d+)-tecken\.mp4\?v=(.+)$/;

const subjects: string[] = [];
const subjectIndex = new Map<string, number>();
const wordClasses: string[] = [];
const wordClassIndex = new Map<string, number>();
const indexOf = (list: string[], map: Map<string, number>, value: string) => {
  let i = map.get(value);
  if (i === undefined) {
    i = list.length;
    list.push(value);
    map.set(value, i);
  }
  return i;
};

// "Samma betydelse"-grupper. Källdatan är inte alltid symmetrisk, så vi slår ihop grupperna (union-find).
const parent = new Map<string, string>();
const find = (x: string): string => {
  let root = x;
  while ((parent.get(root) ?? root) !== root) root = parent.get(root)!;
  parent.set(x, root);
  return root;
};
for (const id of wordIds) {
  for (const other of sourceWords[id].samma_betydelse ?? []) {
    if (other !== id && sourceWords[other]) {
      const a = find(id);
      const b = find(other);
      if (a !== b) parent.set(a, b);
    }
  }
}
const groupSizes = new Map<string, number>();
for (const id of wordIds) groupSizes.set(find(id), (groupSizes.get(find(id)) ?? 0) + 1);
const groupNumber = new Map<string, number>();

// Källdatan innehåller ämnen som är två ämnen ihopskrivna utan avgränsare, t.ex.
// "Djur / AllmäntDjur / Hästar". Dela upp dem när båda delarna finns som egna ämnen.
const allSubjects = new Set(wordIds.flatMap((id) => sourceWords[id].ämne ?? []));
const splitSubject = (subject: string): string[] => {
  const parts = subject.split(/(?<=[a-zåäö)])(?=[A-ZÅÄÖ])/);
  return parts.length > 1 && parts.every((p) => allSubjects.has(p)) ? parts : [subject];
};

const words: RawWordRow[] = wordIds.map((id) => {
  const w = sourceWords[id];
  const m = WORD_VIDEO.exec(w.video_url);
  const video: string | [string, string] =
    m && m[1] === id.slice(0, 2) && m[3] === id
      ? m[4] === DEFAULT_VIDEO_VERSION
        ? m[2]
        : [m[2], m[4]]
      : ['', w.video_url]; // ovanligt format: hela sökvägen

  const root = find(id);
  let group = 0;
  if ((groupSizes.get(root) ?? 1) > 1) {
    if (!groupNumber.has(root)) groupNumber.set(root, groupNumber.size + 1);
    group = groupNumber.get(root)!;
  }

  return [
    id,
    w.ord.trim(),
    (w.beskrivning ?? '').trim(),
    video,
    w.ordklass ? indexOf(wordClasses, wordClassIndex, w.ordklass) : -1,
    [...new Set((w.ämne ?? []).flatMap(splitSubject))].map((s) => indexOf(subjects, subjectIndex, s)),
    group,
  ];
});

// ---------------------------------------------------------------- Fraser

const sourcePhrases = readJson<Record<string, SourcePhrase>>(join(pub, 'fras_database.json'));
const phraseIndex = readJson<{ phrase_to_words: Record<string, string[]> }>(join(pub, 'phrase_index.json'));
const PHRASE_VIDEO = /^\/movies\/(.+)$/;
const LEVELS: Record<string, number> = { N1: 1, N2: 2, N3: 3, N4: 4 };

/** Platshållare i lexikonets data, t.ex. "Översättning1 kommer...", som inte är riktiga meningar. */
const PLACEHOLDER = /^Översättning\d*\s+kommer/i;

const phrases: RawPhraseRow[] = Object.values(sourcePhrases)
  .filter((p) => p.fras && !PLACEHOLDER.test(p.fras.trim()))
  .sort((a, b) => a.id.localeCompare(b.id))
  .map((p) => {
    const words = (phraseIndex.phrase_to_words[p.id] ?? []).filter((id) => sourceWords[id]);
    const m = PHRASE_VIDEO.exec(p.video_url ?? '');
    return [p.id, p.fras.trim(), m ? m[1] : '', LEVELS[p.meningsnivå ?? ''] ?? 0, [...new Set(words)], p.ord_id ?? ''];
  });

// ---------------------------------------------------------------- Detaljer (laddas vid behov)

/**
 * Video för en exempelmening. Många meningar saknas i fras_database.json, men adressen går att räkna ut:
 * fras-id = ord-id (5 siffror) + löpnummer, och videon heter <ordets slug>-<ord-id>-fras-<nr>.mp4.
 */
const phraseVideo = (phraseId: string): string => {
  const known = sourcePhrases[phraseId]?.video_url;
  if (known && known.startsWith('/movies/')) return known.slice('/movies/'.length);
  const word = sourceWords[phraseId.slice(0, 5)];
  const m = word && WORD_VIDEO.exec(word.video_url);
  return m ? `${m[1]}/${m[2]}-${word.id}-fras-${phraseId.slice(5)}.mp4` : '';
};

const details: Record<string, DetailsFile> = {};
for (const id of wordIds) {
  const w = sourceWords[id];
  const shard = id.slice(0, 2);
  // Samma mening förekommer ibland flera gånger (under olika id) – visa den bara en gång
  const seenTexts = new Set<string>();
  const examples = [...(w.exempel?.primära ?? []), ...(w.exempel?.sekundära ?? [])]
    .filter((e) => e && e.text && /^\d{6}$/.test(e.id) && !PLACEHOLDER.test(e.text.trim()))
    .filter((e) => {
      const key = e.text.trim().toLowerCase();
      if (seenTexts.has(key)) return false;
      seenTexts.add(key);
      return true;
    })
    .map((e) => [e.id, e.text.trim(), phraseVideo(e.id)] as [string, string, string]);
  const occurrences = Object.entries(w.förekomster ?? {}).map(([k, v]) => [k, Number(v) || 0] as [string, number]);
  const comments = (w.kommentar ?? []).filter((c) => c && !/^\d+$/.test(c)); // rena siffror är interna räknare
  const alternatives = (w.alternativa_betydelser ?? []).filter((a) => a !== id && sourceWords[a]);
  (details[shard] ??= {})[id] = {
    f: (w.formbeskrivning ?? '').trim() || undefined,
    e: examples.length ? examples : undefined,
    o: occurrences.length ? occurrences : undefined,
    k: comments.length ? comments : undefined,
    a: alternatives.length ? alternatives : undefined,
  };
}

// ---------------------------------------------------------------- Ordlistor

const oldListsModule = await import(pathToFileURL(join(sourceRoot, 'src/types/wordLists.ts')).href);
const sourceLists: {
  id: string;
  name: string;
  description: string;
  wordIds: string[];
  difficulty: Difficulty;
  priority: number;
}[] = oldListsModule.getAllWordLists({});

// Egna ordlistor som inte fanns i första versionen (t.ex. Första orden) läggs till här.
const ownLists = readJson<ListsFile>(resolve('scripts/egna-ordlistor.json'));

const lists: ListsFile = [...sourceLists, ...ownLists]
  .map((l) => ({
    id: l.id,
    name: l.name.trim(),
    description: l.description.trim(),
    difficulty: l.difficulty,
    priority: l.priority,
    wordIds: [...new Set(l.wordIds)].filter((id) => sourceWords[id]),
  }))
  .filter((l) => l.wordIds.length > 0)
  .sort((a, b) => a.priority - b.priority);

// ---------------------------------------------------------------- Korpus

const korpusIndex = readJson<SourceKorpusIndex>(join(pub, 'korpus_index.json'));
// Korpusens webbplats har bytt adresser till videorna sedan originaldatan skapades.
// De aktuella adresserna finns i scripts/korpus-videos.json (se README för hur den uppdateras).
const korpusVideos = readJson<Record<string, string[]>>(resolve('scripts/korpus-videos.json'));
const KORPUS_STORAGE = 'https://teckensprakskorpus.su.se/storage/custom/';
const korpusOut: KorpusIndexFile = [];
const korpusFiles: Record<string, KorpusFile> = {};
for (const f of korpusIndex.files) {
  const src = readJson<SourceKorpusFile>(join(pub, 'korpus', f.json_file));
  const tiers = src.tiers.map((t) => t.name);
  const tierIdx = new Map(tiers.map((t, i) => [t, i]));
  const annotations = Object.values(src.annotations)
    .flat()
    .filter((a) => a.value && a.value.trim() && tierIdx.has(a.tier_name))
    .map((a) => [tierIdx.get(a.tier_name)!, round(a.start_time), round(a.end_time), a.value.trim()] as KorpusFile['a'][number])
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  const duration = annotations.reduce((max, a) => Math.max(max, a[2]), 0);
  korpusFiles[f.filename] = { t: tiers, a: annotations };
  korpusOut.push({
    id: f.filename,
    title: f.title.trim(),
    videos: korpusVideos[f.filename]?.map((name) => KORPUS_STORAGE + name) ?? [f.video_url || src.media_descriptors?.[0]?.media_url || ''],
    signers: f.s,
    duration: Math.round(duration),
    words: [...new Set(f.gloss_ids)].filter((id) => sourceWords[id]),
  });
}
korpusOut.sort((a, b) => a.title.localeCompare(b.title, 'sv'));

function round(n: number) {
  return Math.round(n * 100) / 100;
}

// ---------------------------------------------------------------- Skriv

rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'details'), { recursive: true });
mkdirSync(join(out, 'korpus'), { recursive: true });

console.log('Skriver:');
const wordsFile: WordsFile = { subjects, wordClasses, words };
writeJson(join(out, 'words.json'), wordsFile);
const phrasesFile: PhrasesFile = phrases;
writeJson(join(out, 'phrases.json'), phrasesFile);
writeJson(join(out, 'lists.json'), lists);
writeJson(join(out, 'korpus/index.json'), korpusOut);
for (const [shard, data] of Object.entries(details)) writeFileSync(join(out, 'details', `${shard}.json`), JSON.stringify(data));
console.log(`  public/data/details/  ${Object.keys(details).length} filer`);
for (const [id, data] of Object.entries(korpusFiles)) writeFileSync(join(out, 'korpus', `${id}.json`), JSON.stringify(data));
console.log(`  public/data/korpus/   ${Object.keys(korpusFiles).length} filer`);

console.log(
  `\n${words.length} ord, ${phrases.length} fraser, ${lists.length} ordlistor, ${korpusOut.length} berättelser, ` +
    `${subjects.length} ämnen, ${groupNumber.size} betydelsegrupper`,
);
