import { useState } from 'react';
import type { Word } from '../data/types';
import { useLibrary } from '../data/hooks';
import { variantsOf } from '../data/load';
import { Video } from './Video';

interface SignVideoProps {
  word: Word;
  speed?: number;
  /** Visa alla varianter efter varandra (standard). Annars bara ordets egen video. */
  withVariants?: boolean;
}

/**
 * Teckenvideo för ett ord. Har ordet flera varianter (samma ordtext) spelas de efter varandra,
 * och man kan välja variant med knapparna under videon.
 */
export function SignVideo({ word, speed = 1, withVariants = true }: SignVideoProps) {
  const lib = useLibrary();
  const variants = withVariants ? variantsOf(lib, word) : [word];
  const [index, setIndex] = useState(0);
  const [wordId, setWordId] = useState(word.id);
  if (wordId !== word.id) {
    setWordId(word.id);
    setIndex(0);
  }
  const current = variants[Math.min(index, variants.length - 1)];
  const many = variants.length > 1;

  return (
    <div className="sign-video">
      <Video
        src={current.video}
        speed={speed}
        loop={!many}
        onEnded={many ? () => setIndex((i) => (i + 1) % variants.length) : undefined}
        label={`Tecknet för ${word.word}${many ? `, variant ${index + 1} av ${variants.length}` : ''}`}
      />
      {many && (
        <div className="variant-picker" role="group" aria-label="Varianter">
          <span className="variant-picker__label">
            Variant {index + 1} av {variants.length}
          </span>
          {variants.map((v, i) => (
            <button
              key={v.id}
              type="button"
              className="variant-picker__dot"
              aria-pressed={i === index}
              aria-label={`Visa variant ${i + 1}${v.description ? ` (${v.description})` : ''}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
