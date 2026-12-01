/**
 * Grammatik: typer för lektionerna och övningarna.
 *
 * Lektionerna är data (se content/). Varje lektion har korta avsnitt med text och exempel. Exemplen pekar på tecken
 * och meningar i Teckenspråkslexikon (via ord-id) och på korta klipp ur STS-korpus (via klipp-id i clips.ts), så
 * att videorna alltid kommer från samma källor som resten av appen.
 */

export type ChapterId = 'grund' | 'tecken' | 'former' | 'meningar' | 'rummet';

/** Ett tecken i en glosmening: ord-id i lexikonet och glosan som visas, t.ex. { id: '00699', gloss: 'HAR-GJORT' }. */
export interface SignRef {
  id: string;
  gloss: string;
}

export type Example =
  /** Ett tecken ur lexikonet. form = visa lexikonets formbeskrivning under videon. */
  | { type: 'sign'; id: string; gloss: string; meaning?: string; note?: string; form?: boolean }
  /** En exempelmening ur lexikonet: meningen phrase hör till ordet word (finns i ordets detaljer). */
  | { type: 'sentence'; word: string; phrase: string; note?: string }
  /** En glosmening som spelas upp tecken för tecken med lexikonets videor. */
  | { type: 'sequence'; signs: SignRef[]; meaning: string; note?: string }
  /** Ett klipp ur STS-korpus (se clips.ts). */
  | { type: 'clip'; clip: string; note?: string };

export interface Section {
  heading?: string;
  text: string[];
  /** Begrepp och förklaring, visas som en kort lista */
  list?: [string, string][];
  examples?: Example[];
  /** Länkar till andra delar av appen */
  links?: { to: string; label: string }[];
}

export interface Lesson {
  id: string;
  chapter: ChapterId;
  title: string;
  summary: string;
  sections: Section[];
  exercise?: Exercise;
  /** Sidor i Isofs webbutbildning: sökväg efter kursens adress och rubrik */
  isof: [path: string, title: string][];
}

export interface Chapter {
  id: ChapterId;
  title: string;
  description: string;
}

// ------------------------------------------------------------------ Övningar

/** En sak att klassa: ett tecken (ord-id) eller ett korpusklipp. */
export type ClassifyItem = { id: string; gloss: string; answer: string } | { clip: string; answer: string };

export interface SequenceItem {
  signs: SignRef[];
  answer: string;
  /** Felaktiga svarsalternativ. Saknas några fylls de på med svaren från de andra meningarna. */
  wrong: string[];
}

export interface OrderItem {
  /** Svenska meningen som ska tecknas */
  meaning: string;
  /** Tecknen i rätt ordning */
  signs: SignRef[];
  /** Andra ordningar som också räknas som rätt */
  also?: SignRef[][];
  /** Visas efter svaret, t.ex. om varför flera ordningar går */
  note?: string;
}

/**
 * En del av en övning. En omgång blandar delarna och tar count frågor från varje.
 *  signMeaning    – se ett tecken, välj betydelse bland tecknen i pool
 *  count          – hur många? Ett siffertecken (talet inbyggt), svara med talet 1–5. Vad tecknet handlar om står
 *                   ovanför videon, så det enda man behöver se är handformen
 *  sequence       – se en glosmening tecken för tecken, välj betydelse
 *  order          – lägg tecknen i rätt ordning för en svensk mening
 *  classify       – se ett tecken eller klipp, välj kategori
 *  form           – se ett tecken ur pool, välj lexikonets formbeskrivning
 *  wordClass      – se ett tecken, välj ordklass enligt lexikonet
 *  phrase         – se en mening ur lexikonet: nekad eller inte / vilken satstyp
 */
export type Task =
  | { type: 'signMeaning'; question: string; pool: { id: string; label: string }[]; count: number }
  | {
      type: 'count';
      /** Antal frågor med de vanliga räkneorden ETT–FEM först, så att man ser handformerna */
      plain: number;
      /** Lexikonets ämne och texten som visas ovanför videon, t.ex. ['Siffror / Kronor', 'Kronor'] */
      subjects: [subject: string, label: string][];
      count: number;
    }
  | { type: 'sequence'; items: SequenceItem[]; count: number }
  | { type: 'order'; items: OrderItem[]; count: number }
  | { type: 'classify'; question: string; options: string[]; items: ClassifyItem[]; count: number }
  | { type: 'form'; pool: string[]; count: number }
  | { type: 'wordClass'; count: number }
  | {
      type: 'phrase';
      kind: PhraseKind;
      count: number;
      /** Bara korta meningar på lexikonets lättaste nivåer (för nybörjare) */
      easy?: boolean;
    };

/** negation: nekad eller inte. question: fråga eller påstående. sentenceType: påstående, ja/nej-fråga eller frågeordsfråga. */
export type PhraseKind = 'negation' | 'question' | 'sentenceType';

export interface Exercise {
  title: string;
  intro: string;
  tasks: Task[];
}

/** En korpusberättelse-del: från start till slut (sekunder) i berättelsen story. */
export interface Clip {
  story: string;
  start: number;
  end: number;
  /** Korpusens glosor för klippet, förenklade */
  gloss: string;
  /** Översättningen i korpusen */
  meaning: string;
}

// ------------------------------------------------------------------ Frågor i en omgång

interface QuestionBase {
  /** Frågan som ställs, t.ex. "Vad betyder meningen?" */
  prompt: string;
  /** Vad som visas i resultatlistan */
  label: string;
}

export type Question =
  | (QuestionBase & {
      kind: 'sign';
      wordId: string;
      /** Visas stort ovanför videon */
      gloss?: string;
      /** Visas litet ovanför videon, t.ex. "Klockslag" */
      hint?: string;
      /** Visas efter svaret, t.ex. "klockan fem" */
      reveal?: string;
      options: string[];
      answer: string;
    })
  | (QuestionBase & { kind: 'clip'; clip: string; options: string[]; answer: string })
  | (QuestionBase & { kind: 'sequence'; signs: SignRef[]; options: string[]; answer: string })
  | (QuestionBase & {
      kind: 'phrase';
      video: string;
      text: string;
      options: string[];
      answer: string;
      /** Visas ovanför videon, t.ex. vad man ska titta på */
      hint?: string;
      /** Visas efter svaret, under meningen */
      explain?: string;
    })
  | (QuestionBase & { kind: 'order'; meaning: string; signs: SignRef[]; also?: SignRef[][]; note?: string; tiles: SignRef[] });
