import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Carousel } from '../components/Carousel';
import { CalendarIcon, CheckIcon, SendIcon } from '../components/Icons';
import { ArcDots } from '../components/ArcDots';
import { DotBar, Glass, Hero } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { levelOf, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { minutesNow } from '../lib/time';

/** "Laundry, 2 samples. Until 7pm" → blocks + optional end time (minutes). */
export function parsePlan(input: string): { items: string[]; until: number | null } {
  let until: number | null = null;
  const text = input.replace(/\buntil\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i, (_m, h: string, m: string | undefined, ap: string | undefined) => {
    const hr = Number(h);
    const mer = ap?.toLowerCase();
    // No am/pm: 1–11 reads as afternoon/evening ("until 7" → 7pm).
    const hour = mer === 'am' ? hr % 12 : mer === 'pm' ? (hr % 12) + 12 : hr >= 1 && hr <= 11 ? hr + 12 : hr % 24;
    until = Math.min(23 * 60, hour * 60 + Number(m ?? 0));
    return '';
  });
  const items = text
    .split(/[,.;\n]|\band\b/i)
    .map((s) => s.trim())
    .filter(Boolean);
  return { items, until };
}

export default function Plan() {
  const game = useGame();
  const [draft, setDraft] = useState('');
  const done = game.blocks.filter((b) => b.done).length;
  const left = Math.max(0, game.freeUntil - minutesNow());

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const { items, until } = parsePlan(draft);
    if (until !== null) game.setFreeUntil(until);
    if (items.length) game.setBlocks(items);
    setDraft('');
  };

  const useTasks = () => {
    const existing = new Set(game.blocks.map((b) => b.text));
    const tasks = game.mind.filter((m) => m.kind === 'tasks' && !existing.has(m.text)).map((m) => m.text);
    if (tasks.length) game.setBlocks(tasks);
  };

  return (
    <div className="screen">
      <TopBar
        right={
          <Link to="/plan/month" className="pill glass">
            <CalendarIcon />
            Month
          </Link>
        }
      />
      <h1 className="title">Today's run</h1>

      <Carousel label="Today">
        <Hero tone="magenta">
          <div className="row">
            <span className="label label--strong">Day progress</span>
            <span className="label label--strong">{Math.round(left / 60)}h left</span>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '6px 0' }}>
            <div className="big" style={{ fontSize: 52 }}>
              {done}/{game.blocks.length}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              blocks done
            </span>
          </div>
          <ArcDots progress={game.blocks.length ? done / game.blocks.length : 0} />
        </Hero>
        <Hero tone="ember">
          <span className="label label--strong">Grit today</span>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '6px 0' }}>
            <div className="big" style={{ fontSize: 52 }}>
              LV {levelOf(game.xp.grit)}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              {xpIntoLevel(game.xp.grit)} / {XP_PER_LEVEL} XP
            </span>
          </div>
          <DotBar value={xpIntoLevel(game.xp.grit) / XP_PER_LEVEL} label="Grit XP" />
        </Hero>
      </Carousel>

      <Glass radius={28}>
        <form className="stack" style={{ gap: 12 }} onSubmit={submit}>
          <p className="muted" style={{ margin: 0 }}>
            Tell me what you need to get done and how long you've got. I'll plan around your calendar and gym day.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button type="button" className="chip" onClick={game.finishCurrentBlock}>
              Finished current
            </button>
            <button type="button" className="chip" onClick={() => game.setFreeUntil(Math.min(23 * 60, game.freeUntil + 30))}>
              30 min behind
            </button>
            <button type="button" className="chip" onClick={useTasks}>
              Use my tasks
            </button>
          </div>
          <div className="composer">
            <label>
              <span className="sr-only">Message</span>
              <input className="field" type="text" placeholder="Laundry, 2 samples. Until 7pm" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </label>
            <button type="submit" aria-label="Send" className="icon-btn icon-btn--solid">
              <SendIcon />
            </button>
          </div>
        </form>
      </Glass>

      {game.blocks.length > 0 && (
        <Glass radius={26} padding="6px 16px" as="ul" style={{ listStyle: 'none', margin: 0 }}>
          {game.blocks.map((b) => (
            <li key={b.id} className="list-row">
              <button
                type="button"
                role="checkbox"
                aria-checked={b.done}
                aria-label={b.text}
                onClick={() => game.toggleBlock(b.id)}
                className={b.done ? 'icon-btn icon-btn--sm icon-btn--solid' : 'icon-btn icon-btn--sm glass'}
              >
                {b.done && <CheckIcon />}
              </button>
              <span style={{ flex: 1, fontSize: 15, textDecoration: b.done ? 'line-through' : 'none', color: b.done ? 'var(--muted)' : 'var(--text)' }}>{b.text}</span>
            </li>
          ))}
        </Glass>
      )}
    </div>
  );
}
