import { useState, type FormEvent } from 'react';
import { MicIcon, SendIcon } from '../components/Icons';
import { DotBar, Glass, Hero } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { MIND_DAILY_LIMIT, useGame, type EntryKind } from '../state/game';
import { levelOf } from '../lib/skills';

const KINDS: { kind: EntryKind; label: string }[] = [
  { kind: 'tasks', label: 'Tasks' },
  { kind: 'ideas', label: 'Ideas' },
  { kind: 'notes', label: 'Notes' },
  { kind: 'worries', label: 'Worries' },
];
const MAX_CHARS = 500;

type SpeechCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
};

export default function Mind() {
  const game = useGame();
  const [kind, setKind] = useState<EntryKind>('tasks');
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const left = MIND_DAILY_LIMIT - game.mindToday;

  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  const Speech = w.SpeechRecognition ?? w.webkitSpeechRecognition;

  const dictate = () => {
    if (!Speech || listening) return;
    const rec = new Speech();
    rec.lang = navigator.language;
    rec.interimResults = false;
    rec.onresult = (e) => setDraft((d) => `${d} ${e.results[0][0].transcript}`.trim().slice(0, MAX_CHARS));
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.trim() || left <= 0) return;
    game.addMindEntry(kind, draft.trim());
    setDraft('');
  };

  const shown = game.mind.filter((m) => m.kind === kind).slice(0, 6);

  return (
    <div className="screen">
      <TopBar right={<span className="label label--strong">Mind · LV {levelOf(game.xp.mind)}</span>} />
      <h1 style={{ margin: 0, textAlign: 'center', fontSize: 26, fontWeight: 500 }}>Brain dump</h1>

      <div role="tablist" aria-label="Entry type" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
        {KINDS.map((k) => (
          <button
            key={k.kind}
            type="button"
            role="tab"
            aria-selected={kind === k.kind}
            aria-label={`Open ${k.label}`}
            onClick={() => setKind(k.kind)}
            className="glass"
            style={{
              borderRadius: 18,
              padding: '10px 0',
              display: 'grid',
              justifyItems: 'center',
              gap: 2,
              color: 'var(--text)',
              outline: kind === k.kind ? '1px solid var(--text)' : undefined,
              outlineOffset: -1,
            }}
          >
            <div className="big" style={{ fontSize: 22 }}>
              {game.mind.filter((m) => m.kind === k.kind).length}
            </div>
            <span className="muted" style={{ fontSize: 11 }}>
              {k.label}
            </span>
          </button>
        ))}
      </div>

      {shown.length > 0 && (
        <Glass radius={22} padding="4px 16px" as="ul" style={{ listStyle: 'none', margin: 0 }}>
          {shown.map((m) => (
            <li key={m.id} className="list-row" style={{ fontSize: 14 }}>
              {m.text}
            </li>
          ))}
        </Glass>
      )}

      <div aria-hidden="true" style={{ flex: 1 }} />

      <Hero tone="indigo" radius={30} padding={16}>
        <form className="stack" onSubmit={submit}>
          <div className="row row--baseline">
            <span style={{ fontSize: 12 }}>{draft.length}</span>
            <span className="muted" style={{ fontSize: 13 }}>
              {left > 0 ? "Say what's on your mind" : 'No entries left today'}
            </span>
            <span style={{ fontSize: 12 }}>{MAX_CHARS}</span>
          </div>
          <DotBar value={draft.length / MAX_CHARS} color="var(--accent)" height={14} label="Characters used" />
          <div className="composer">
            <button
              type="button"
              aria-label={listening ? 'Listening' : 'Dictate'}
              aria-pressed={listening}
              disabled={!Speech}
              className="icon-btn glass"
              onClick={dictate}
              style={{ opacity: Speech ? 1 : 0.5 }}
            >
              <MicIcon />
            </button>
            <label>
              <span className="sr-only">Entry</span>
              <input
                className="field"
                style={{ background: 'rgba(0,0,0,.3)' }}
                type="text"
                placeholder="Ramble here…"
                maxLength={MAX_CHARS}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </label>
            <button type="submit" aria-label="Send" className="icon-btn icon-btn--solid" disabled={left <= 0}>
              <SendIcon />
            </button>
          </div>
        </form>
      </Hero>
    </div>
  );
}
