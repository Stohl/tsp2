import { useState, type ReactNode } from 'react';
import { useAsync, useLibrary } from '../../data/hooks';
import { loadWordDetails } from '../../data/load';
import { Video } from '../../components/Video';
import { Icon } from '../../components/Icon';
import { useWordSheet } from '../word/WordSheet';
import { CLIPS } from './clips';
import { ClipVideo, SignSequence, useClipSource } from './media';
import type { Example } from './types';

/** Lexikonets meningar har ibland nivån efter punkten, t.ex. "…jacka.N1". */
export const cleanSentence = (text: string) => text.replace(/N\d\s*$/, '').trim();

/**
 * Ett exempel i en lektion. Videon laddas först när man trycker – en lektion har många exempel, och alla
 * videor på en gång skulle bli tungt på mobilen.
 */
export function ExampleCard({ example }: { example: Example }) {
  switch (example.type) {
    case 'sign':
      return <SignExample example={example} />;
    case 'sentence':
      return <SentenceExample example={example} />;
    case 'sequence':
      return <SequenceExample example={example} />;
    case 'clip':
      return <ClipExample example={example} />;
  }
}

function Card({
  kind,
  head,
  playLabel,
  media,
  children,
  whenOpen,
}: {
  kind: string;
  head: ReactNode;
  playLabel: string;
  media: () => ReactNode;
  children?: ReactNode;
  /** Visas först när videon är öppen */
  whenOpen?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <figure className={`gr-ex gr-ex--${kind}`} data-open={open || undefined}>
      <div className="gr-ex__head">{head}</div>
      {open ? (
        <div className="gr-ex__media">{media()}</div>
      ) : (
        <button type="button" className="gr-ex__poster" onClick={() => setOpen(true)}>
          <span className="gr-ex__play" aria-hidden="true">
            <Icon name="play" size={18} />
          </span>
          {playLabel}
        </button>
      )}
      {(children || (open && whenOpen)) && (
        <figcaption className="gr-ex__caption">
          {children}
          {open && whenOpen}
        </figcaption>
      )}
    </figure>
  );
}

function SignExample({ example }: { example: Extract<Example, { type: 'sign' }> }) {
  const lib = useLibrary();
  const openWord = useWordSheet();
  const word = lib.byId.get(example.id);
  if (!word) return null;
  return (
    <Card
      kind="sign"
      head={
        <>
          <span className="gr-ex__gloss">{example.gloss}</span>
          {example.meaning && <span className="gr-ex__meaning">’{example.meaning}’</span>}
        </>
      }
      playLabel="Visa"
      media={() => <Video src={word.video} loop label={`Tecknet ${example.gloss}`} />}
      whenOpen={
        <>
          {example.form && <FormDescription id={example.id} />}
          <button type="button" className="btn btn--text btn--small gr-ex__more" onClick={() => openWord(word.id)}>
            Mer om tecknet
          </button>
        </>
      }
    >
      {example.note && <span className="gr-ex__note">{example.note}</span>}
    </Card>
  );
}

function FormDescription({ id }: { id: string }) {
  const details = useAsync(() => loadWordDetails(id), [id]);
  if (!details.data?.form) return null;
  return (
    <span className="gr-ex__form">
      <span className="gr-ex__form-label">Lexikonet:</span> {details.data.form.replace(/\s*\/\/\s*/g, ' // ')}
    </span>
  );
}

function SentenceExample({ example }: { example: Extract<Example, { type: 'sentence' }> }) {
  const details = useAsync(() => loadWordDetails(example.word), [example.word]);
  const sentence = details.data?.examples.find((e) => e.phraseId === example.phrase);
  if (details.data && (!sentence || !sentence.video)) return null;
  const text = sentence ? cleanSentence(sentence.text) : '';
  return (
    <Card
      kind="sentence"
      head={<span className="gr-ex__sentence">{text || '…'}</span>}
      playLabel="Visa meningen"
      media={() =>
        sentence ? <Video src={sentence.video} label={text} /> : <div className="video video--missing">Laddar …</div>
      }
    >
      {example.note && <span className="gr-ex__note">{example.note}</span>}
      <span className="gr-ex__source">Mening ur lexikonet</span>
    </Card>
  );
}

function SequenceExample({ example }: { example: Extract<Example, { type: 'sequence' }> }) {
  return (
    <Card
      kind="sequence"
      head={
        <>
          <span className="gr-ex__gloss">{example.signs.map((s) => s.gloss).join(' ')}</span>
          <span className="gr-ex__meaning">’{example.meaning}’</span>
        </>
      }
      playLabel="Spela tecken för tecken"
      media={() => <SignSequence signs={example.signs} />}
    >
      {example.note && <span className="gr-ex__note">{example.note}</span>}
    </Card>
  );
}

function ClipExample({ example }: { example: Extract<Example, { type: 'clip' }> }) {
  const clip = CLIPS[example.clip];
  const title = useClipSource(example.clip);
  if (!clip) return null;
  return (
    <Card
      kind="clip"
      head={
        <>
          <span className="gr-ex__sentence">{clip.meaning}</span>
          <span className="gr-ex__gloss gr-ex__gloss--muted">{clip.gloss}</span>
        </>
      }
      playLabel="Visa klippet"
      media={() => <ClipVideo clipId={example.clip} />}
    >
      {example.note && <span className="gr-ex__note">{example.note}</span>}
      <span className="gr-ex__source">STS-korpus{title ? `: ${title}` : ''}</span>
    </Card>
  );
}
