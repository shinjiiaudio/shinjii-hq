import { useState, type FormEvent } from 'react';
import { MicIcon, SendIcon } from '../components/Icons';
import { ItemRow } from '../components/ItemRow';
import { DotBar, Glass, Hero } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { useGame, type Kind } from '../state/game';
import { levelOf } from '../lib/skills';
import { clock } from '../lib/time';
import type { DumpResult } from '../lib/dump';

const KINDS: { kind: Kind; label: string; one: string; empty: string }[] = [
  { kind: 'tasks', label: 'Tasks', one: 'task', empty: 'Tasks you dump land here and in today’s Plan.' },
  { kind: 'ideas', label: 'Ideas', one: 'idea', empty: '“What if…”, “could make…” and the like land here.' },
  { kind: 'notes', label: 'Notes', one: 'note', empty: 'Anything that isn’t a task, idea or worry.' },
  { kind: 'worries', label: 'Worries', one: 'worry', empty: 'Get them out of your head. Tick them off when you’ve let them go.' },
];
const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
const MAX_CHARS = 500;

type SpeechCtor = new () => {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
  onend: () => void;
  start: () => void;
};

/** "2 tasks → Plan · 1 idea · weigh-in 54 kg" */
function receipt(r: DumpResult): string {
  const parts: string[] = [];
  for (const k of KINDS) {
    const n = r.items.filter((i) => i.kind === k.kind).length;
    if (n) parts.push(`${n} ${n === 1 ? k.one : k.label.toLowerCase()}${k.kind === 'tasks' ? ' → Plan' : ''}`);
  }
  if (r.weighKg !== null) parts.push(`weigh-in ${r.weighKg} kg → Fuel`);
  if (r.until !== null) parts.push(`free until ${clock(r.until)}`);
  if (r.gym) parts.push('gym today ✓');
  if (r.energy !== null) parts.push(`energy → ${ENERGY[r.energy - 1]}`);
  return parts.length ? `Filed: ${parts.join(' · ')}` : 'Nothing to file there.';
}

export default function Mind() {
  const game = useGame();
  const [kind, setKind] = useState<Kind>('tasks');
  const [draft, setDraft] = useState('');
  const [listening, setListening] = useState(false);
  const [last, setLast] = useState<string | null>(null);
  const [showDone, setShowDone] = useState(false);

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
    if (!draft.trim()) return;
    const r = game.dump(draft.trim());
    setLast(receipt(r));
    const first = r.items[0]?.kind;
    if (first) setKind(first);
    setDraft('');
  };

  const ofKind = game.items.filter((i) => i.kind === kind);
  const open = ofKind.filter((i) => !i.done);
  const done = ofKind.filter((i) => i.done);
  const meta = KINDS.find((k) => k.kind === kind)!;

  return (
    <div className="screen">
      <TopBar right={<span className="label label--strong">Mind · LV {levelOf(game.xp.mind)}</span>} />
      <h1 className="title" style={{ textAlign: 'center', fontSize: 30, fontWeight: 800 }}>
        Brain dump
      </h1>

      <div role="tablist" aria-label="Filed under" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 8 }}>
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
              {game.items.filter((m) => m.kind === k.kind && !m.done).length}
            </div>
            <span className="muted" style={{ fontSize: 11 }}>
              {k.label}
            </span>
          </button>
        ))}
      </div>

      <Glass radius={22} padding="6px 16px" role="tabpanel" aria-label={meta.label}>
        {open.length ? (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {open.map((it) => (
              <ItemRow key={it.id} item={it} />
            ))}
          </ul>
        ) : (
          <p className="muted" style={{ margin: '10px 0', fontSize: 13 }}>
            {meta.empty}
          </p>
        )}
        {done.length > 0 && (
          <>
            <button type="button" className="label" style={{ background: 'none', border: 0, padding: '8px 0', cursor: 'pointer' }} onClick={() => setShowDone((v) => !v)}>
              {showDone ? 'Hide' : 'Show'} {done.length} checked off
            </button>
            {showDone && (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {done.map((it) => (
                  <ItemRow key={it.id} item={it} />
                ))}
              </ul>
            )}
          </>
        )}
      </Glass>

      <div aria-hidden="true" style={{ flex: 1 }} />

      <Hero tone="indigo" radius={30} padding={16}>
        <form className="stack" onSubmit={submit}>
          <div className="row row--baseline">
            <span style={{ fontSize: 12 }}>{draft.length}</span>
            <span className="muted" style={{ fontSize: 13, textAlign: 'center' }} aria-live="polite">
              {last ?? "Say what's on your mind"}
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
            <button type="submit" aria-label="Send" className="icon-btn icon-btn--solid">
              <SendIcon />
            </button>
          </div>
        </form>
      </Hero>
    </div>
  );
}
