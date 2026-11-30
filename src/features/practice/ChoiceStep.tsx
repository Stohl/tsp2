import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { flushSync } from 'react-dom';
import type { Word } from '../../data/types';
import { pickChoices } from '../../lib/session';
import { SignVideo } from '../../components/SignVideo';
import { useStore } from '../../state/store';
import { useTapGuard } from '../../components/useTapGuard';
import { AnswerFeedback } from './AnswerFeedback';

interface Props {
  word: Word;
  pool: Word[];
  fallback: Word[];
  /** `time`: handalfabetet, hur lång tid det tog att svara rätt och hur många fel man gjorde innan */
  onAnswer: (correct: boolean, time?: AnswerTime) => void;
  /** Saknas för ord som redan är i Kan; knappen döljs men tar samma plats */
  onMarkLearned?: () => void;
  /** Visa ordets varianter i videon (standard). Handalfabetet visar bara bokstaven. */
  withVariants?: boolean;
  /** Sudda munnen, så att man läser handen (handalfabetet) */
  maskMouth?: boolean;
  /** Visa alla dessa som svarsalternativ i ett rutnät i stället för fyra knappar (handalfabetet, A–Ö) */
  allChoices?: Word[];
  /** Hur länge rätt och fel svar visas (ms). Handalfabetet går snabbare. */
  pauseRight?: number;
  pauseWrong?: number;
}

export interface AnswerTime {
  /** Från att videon började spela till rätt svar */
  ms: number;
  /** Felaktiga bokstäver innan rätt svar */
  misses: number;
}

/** Hur länge svaret visas innan nästa fråga (ms). Vid fel svar spelas rätt tecken igen, så det visas längre. */
export const PAUSE_RIGHT = 1500;
export const PAUSE_WRONG = 5000;

/**
 * Se tecknet: videon visas och man väljer rätt ord av fyra. Nästa fråga kommer automatiskt.
 * Med handalfabetet (`allChoices`) visas alla bokstäver som knappar, eller en textruta för mobilens tangentbord.
 * Då ligger steget kvar mellan bokstäverna (byts inte ut), så att textrutan behåller fokus och tangentbordet
 * inte stängs mellan frågorna.
 */
export function ChoiceStep({
  word,
  pool,
  fallback,
  onAnswer,
  onMarkLearned,
  withVariants = true,
  maskMouth = false,
  pauseRight = PAUSE_RIGHT,
  pauseWrong = PAUSE_WRONG,
  allChoices,
}: Props) {
  const choices = useMemo(() => allChoices ?? pickChoices(word, pool, fallback), [allChoices, word, pool, fallback]);
  const letters = !!allChoices;
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  /** Handalfabetet: felaktiga bokstäver man har valt. Man går vidare först när man svarar rätt. */
  const [missed, setMissed] = useState<string[]>([]);
  // Ny fråga utan att steget byts ut (handalfabetet): börja om
  const [stepWord, setStepWord] = useState(word.id);
  if (stepWord !== word.id) {
    setStepWord(word.id);
    setPicked(null);
    setTyped('');
    setMissed([]);
  }
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const ready = useTapGuard(500, word.id);
  // Tid för handalfabetets topplista: från att videon börjar spela (eller frågan visas) till rätt svar
  const shownAt = useRef(performance.now());
  const startedAt = useRef<number | null>(null);
  const answerTime = useRef<AnswerTime | undefined>();
  useEffect(() => {
    shownAt.current = performance.now();
    startedAt.current = null;
    answerTime.current = undefined;
  }, [word.id]);
  const onVideoPlaying = () => {
    startedAt.current ??= performance.now();
  };
  const correct = picked === word.id;
  const keyboard = useStore((s) => letters && s.settings.alphabetKeyboard);
  const updateSettings = useStore((s) => s.updateSettings);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const choiceLoop = useStore((s) => s.settings.choiceLoop);
  // Rätt svar: videon stannar. Fel svar: videon spelas igen från början och upprepas medan rätt svar visas.
  // Handalfabetet: videon upprepas alltid, och vid fel visas rätt bokstav tills man har svarat rätt.
  const wrong = letters ? missed.length > 0 : !!picked && picked !== word.id;

  const choose = (id: string) => {
    if (picked || !ready()) return;
    const isRight = id === word.id;
    if (letters && !isRight) {
      setMissed((m) => (m.includes(id) ? m : [...m, id]));
      return;
    }
    setPicked(id);
    // Handalfabetet: rätt bara om första svaret var rätt
    const firstTry = isRight && missed.length === 0;
    if (letters) answerTime.current = { ms: performance.now() - (startedAt.current ?? shownAt.current), misses: missed.length };
    timer.current = setTimeout(() => onAnswer(firstTry, answerTime.current), isRight ? pauseRight : pauseWrong);
  };

  /** Textrutan: sista tecknet som skrevs är svaret */
  const onType = (e: ChangeEvent<HTMLInputElement>) => {
    if (picked) return;
    const letter = e.target.value.slice(-1).toUpperCase();
    const hit = choices.find((c) => c.word.toUpperCase() === letter);
    if (!hit || !ready()) {
      setTyped('');
      return;
    }
    setTyped(letter);
    choose(hit.id);
  };

  /** Byt mellan knappar och tangentbord. Textrutan får fokus direkt, så att mobilens tangentbord öppnas. */
  const switchInput = (keyboardOn: boolean) => {
    flushSync(() => updateSettings({ alphabetKeyboard: keyboardOn }));
    if (keyboardOn) input.current?.focus({ preventScroll: true });
  };

  /**
   * När tangentbordet öppnas skrollar iPhone så att textrutan hamnar mitt i det som syns, och då försvinner
   * halva videon. Skrolla i stället bara så lite som behövs för att textrutan ska synas ovanför tangentbordet
   * (oftast inte alls), så att hela videon syns.
   */
  const fitAboveKeyboard = () => {
    const el = input.current;
    const view = window.visualViewport;
    if (!el || !view || document.activeElement !== el) return;
    const bottom = el.getBoundingClientRect().bottom + window.scrollY;
    window.scrollTo({ top: Math.max(0, bottom + 12 - view.height) });
  };
  useEffect(() => {
    if (!keyboard) return;
    const view = window.visualViewport;
    view?.addEventListener('resize', fitAboveKeyboard);
    return () => view?.removeEventListener('resize', fitAboveKeyboard);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [keyboard]);
  const onInputFocus = () => {
    // Efter iPhones egen skrollning och när tangentbordet har kommit upp
    for (const ms of [0, 150, 400]) setTimeout(fitAboveKeyboard, ms);
  };

  // Tangentbord: 1–4 väljer alternativ (handalfabetet: bokstavens tangent), Enter går vidare direkt
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // I textrutan sköts svaret av onType (annars räknas tangenten två gånger)
      if (e.target instanceof HTMLInputElement && e.key !== 'Enter') return;
      const n = Number(e.key);
      const typed = letters && e.key.length === 1 ? choices.find((c) => c.word.toLowerCase() === e.key.toLowerCase()) : undefined;
      if (!picked && typed) choose(typed.id);
      else if (!picked && !letters && n >= 1 && n <= choices.length) choose(choices[n - 1].id);
      else if (picked && e.key === 'Enter') {
        clearTimeout(timer.current);
        onAnswer(letters ? correct && missed.length === 0 : correct, answerTime.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className={`step${letters ? ' step--letters' : ''}`}>
      <div className="step__stage">
        <SignVideo
          word={word}
          loop={letters || choiceLoop || wrong}
          paused={letters ? !!picked : !!picked && !wrong}
          // Handalfabetet: videon är kort och fortsätter bara, den börjar inte om vid fel
          restartToken={!letters && wrong ? 1 : 0}
          withVariants={withVariants}
          maskMouth={maskMouth}
          onPlaying={letters ? onVideoPlaying : undefined}
        />
        {/* Handalfabetet: rätt bokstav stort över videon vid fel, där den alltid syns (även med mobilens tangentbord) */}
        {letters && wrong && (
          <span className="video-letter video-letter--answer" role="status">
            <span className="video-letter__label">Rätt svar</span>
            {word.word}
          </span>
        )}
      </div>
      {/* Handalfabetet: ingen rubrik, så att videon och svaret får plats ovanför mobilens tangentbord */}
      {!letters && <h2 className="step__question">Vilket ord är det?</h2>}
      {keyboard ? (
        <input
          ref={input}
          className={`letter-input${correct ? ' is-right' : typed && wrong ? ' is-wrong' : ''}`}
          type="text"
          value={typed}
          onChange={onType}
          onFocus={onInputFocus}
          placeholder="Skriv bokstaven"
          aria-label="Skriv bokstaven du ser"
          autoCapitalize="characters"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="next"
        />
      ) : (
        <div className={letters ? 'letter-grid' : 'choices'}>
          {choices.map((c, i) => {
            const state = letters
              ? c.id === word.id && (picked || wrong)
                ? 'is-right'
                : missed.includes(c.id)
                  ? 'is-wrong'
                  : picked
                    ? 'is-faded'
                    : ''
              : !picked
                ? ''
                : c.id === word.id
                  ? 'is-right'
                  : c.id === picked
                    ? 'is-wrong'
                    : 'is-faded';
            return (
              <button
                key={c.id}
                type="button"
                className={`${letters ? 'letter-grid__key' : 'choice'} ${state}`}
                disabled={!!picked}
                onClick={() => choose(c.id)}
                aria-keyshortcuts={letters ? c.word : String(i + 1)}
              >
                {letters ? (
                  c.word
                ) : (
                  <>
                    <span className="choice__word">{c.word}</span>
                    {c.description && <span className="choice__desc">{c.description}</span>}
                  </>
                )}
              </button>
            );
          })}
        </div>
      )}
      <div className="step__after">
        {picked ? (
          // Med tangentbordet syns svaret i textrutan (grön), texten här skulle hamna bakom tangentbordet
          !keyboard && <AnswerFeedback correct={correct} answer={word.word} duration={correct ? pauseRight : pauseWrong} />
        ) : letters && wrong ? (
          // Rätt svar står över videon. Med tangentbordet skulle texten här ändå hamna bakom det.
          !keyboard && <p className="feedback__hint">Tryck på den gröna bokstaven för att gå vidare</p>
        ) : letters ? (
          <button type="button" className="btn btn--text btn--small step__switch" onClick={() => switchInput(!keyboard)}>
            {keyboard ? 'Svara med knapparna' : 'Svara med tangentbordet'}
          </button>
        ) : (
          <button
            type="button"
            className={`btn btn--text step__learned${onMarkLearned ? '' : ' is-placeholder'}`}
            aria-hidden={!onMarkLearned || undefined}
            tabIndex={onMarkLearned ? undefined : -1}
            onClick={() => ready() && onMarkLearned?.()}
          >
            Jag kan det redan
          </button>
        )}
      </div>
    </div>
  );
}
