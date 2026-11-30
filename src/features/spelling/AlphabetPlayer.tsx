import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLibrary } from '../../data/hooks';
import { PreloadVideo, Video } from '../../components/Video';
import { Icon } from '../../components/Icon';
import { SpeedButton } from '../../components/ui';
import { SessionTop } from '../practice/PracticePage';

/**
 * /bokstavering/alfabetet: hela handalfabetet, A–Ö, spelas upp bokstav för bokstav. Bokstaven står stor och
 * halvgenomskinlig över videon, så att man inte behöver titta bort från handen.
 */
export function AlphabetPlayer() {
  const lib = useLibrary();
  const navigate = useNavigate();
  const letters = lib.alphabet;
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [finished, setFinished] = useState(false);
  const [speed, setSpeed] = useState(1);
  /** Ökas när man väljer samma bokstav igen, så att den spelas från början */
  const [restart, setRestart] = useState(0);
  const letter = letters[index];
  const last = letters.length - 1;

  const go = (i: number) => {
    if (i < 0 || i > last) return;
    if (i === index) setRestart((r) => r + 1);
    setIndex(i);
    setFinished(false);
    setPlaying(true);
  };

  const toggle = () => {
    if (finished) go(0);
    else setPlaying((p) => !p);
  };

  const onEnded = () => {
    if (index < last) setIndex(index + 1);
    else {
      setFinished(true);
      setPlaying(false);
    }
  };

  // Tangentbord: mellanslag spelar/pausar, pilarna byter bokstav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null;
      if (target?.closest('input, textarea')) return;
      // Mellanslag på en knapp trycker på knappen, som vanligt
      if (e.key === ' ' && !target?.closest('button, a')) {
        e.preventDefault();
        toggle();
      } else if (e.key === 'ArrowRight') go(index + 1);
      else if (e.key === 'ArrowLeft') go(index - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!letter) return null;

  return (
    <main className="main session alphabet-player">
      <SessionTop title="Handalfabetet A–Ö" onExit={() => navigate('/bokstavering')} />

      <div className="alphabet-player__stage">
        <Video
          src={letter.video}
          speed={speed}
          paused={!playing}
          restartToken={restart}
          onEnded={onEnded}
          label={`Bokstaven ${letter.word}`}
        />
        <span className="alphabet-player__letter" aria-hidden="true">
          {letter.word}
        </span>
      </div>

      <div className="alphabet-player__controls">
        <button type="button" className="icon-btn" aria-label="Föregående bokstav" disabled={index === 0} onClick={() => go(index - 1)}>
          <Icon name="back" />
        </button>
        <button type="button" className="btn alphabet-player__play" onClick={toggle}>
          <Icon name={finished ? 'replay' : playing ? 'pause' : 'play'} size={18} />
          {finished ? 'Börja om' : playing ? 'Pausa' : 'Spela'}
        </button>
        <button type="button" className="icon-btn" aria-label="Nästa bokstav" disabled={index === last} onClick={() => go(index + 1)}>
          <Icon name="forward" />
        </button>
        <SpeedButton value={speed} onChange={setSpeed} />
      </div>

      <div className="letter-grid" role="group" aria-label="Välj bokstav">
        {letters.map((l, i) => (
          <button
            key={l.id}
            type="button"
            className="letter-grid__key"
            aria-pressed={i === index}
            aria-label={`Visa ${l.word}`}
            onClick={() => go(i)}
          >
            {l.word}
          </button>
        ))}
      </div>

      <PreloadVideo src={letters[index + 1]?.video} />
    </main>
  );
}
