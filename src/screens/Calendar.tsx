import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ItemRow } from '../components/ItemRow';
import { Glass, Segmented } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { addDays, dayKey, sameDay, weekdayMon } from '../lib/time';
import { estMinutes, splitWorkouts, suggestFor, WORKOUTS, type WorkoutId } from '../lib/workouts';

type View = 'day' | 'month' | 'year';
const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function monthGrid(year: number, month: number): Date[] {
  const first = new Date(year, month, 1);
  const start = addDays(first, -weekdayMon(first));
  const last = new Date(year, month + 1, 0);
  const end = addDays(last, 6 - weekdayMon(last));
  const days: Date[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

/** What's on each day: finished sessions, booked gym, scheduled tasks. */
function useDayInfo() {
  const game = useGame();
  return (d: Date) => {
    const k = dayKey(d);
    return {
      key: k,
      sessions: game.sessions.filter((s) => s.day === k),
      booked: game.gymPlans[k] ?? null,
      tasks: game.items.filter((i) => i.kind === 'tasks' && i.due === k),
    };
  };
}

function DayAgenda({ date }: { date: Date }) {
  const game = useGame();
  const navigate = useNavigate();
  const info = useDayInfo()(date);
  const today = new Date();
  const isToday = sameDay(date, today);
  const isPast = date < today && !isToday;
  const [workout, setWorkout] = useState<WorkoutId>(info.booked ?? suggestFor(game.split, date, game.trained));
  const [text, setText] = useState('');
  const [time, setTime] = useState('');
  const options = [...new Set([...splitWorkouts(game.split), ...(Object.keys(WORKOUTS) as WorkoutId[])])];

  const add = (e: FormEvent) => {
    e.preventDefault();
    game.addCalendarTask(info.key, text, time || null);
    setText('');
    setTime('');
  };

  const tasks = [...info.tasks].sort((a, b) => (a.time ?? '99').localeCompare(b.time ?? '99'));

  return (
    <Glass radius={26} style={{ display: 'grid', gap: 14 }}>
      <div className="row row--baseline">
        <span style={{ fontSize: 18, fontWeight: 600 }}>{date.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        {isToday && <span className="label" style={{ color: 'var(--accent)' }}>Today</span>}
      </div>

      {/* Gym: only what you did or booked yourself. */}
      <div style={{ display: 'grid', gap: 8 }}>
        <span className="label label--strong">Gym</span>
        {info.sessions.map((s, i) => (
          <div key={i} className="row" style={{ fontSize: 15 }}>
            <span>
              <span style={{ color: 'var(--accent)' }}>✓</span> {WORKOUTS[s.id].name}
            </span>
            <span className="muted" style={{ fontSize: 12 }}>
              {s.minutes} min · +{s.xp} XP
            </span>
          </div>
        ))}
        {info.booked && !info.sessions.length && (
          <div className="row" style={{ fontSize: 15 }}>
            <span>
              <span style={{ display: 'inline-block', width: 8, height: 8, borderRadius: '50%', border: '2px solid var(--accent)', marginRight: 6 }} />
              {WORKOUTS[info.booked].name} booked
            </span>
            <span style={{ display: 'flex', gap: 6 }}>
              {isToday && (
                <button
                  type="button"
                  className="chip"
                  onClick={() => {
                    game.startSession(info.booked!, true);
                    navigate('/body/session');
                  }}
                >
                  Start
                </button>
              )}
              <button type="button" className="chip" onClick={() => game.unbookGym(info.key)}>
                Remove
              </button>
            </span>
          </div>
        )}
        {!info.booked && !info.sessions.length && (isPast ? <span className="muted" style={{ fontSize: 13 }}>No workout logged.</span> : null)}
        {!isPast && !info.sessions.length && (
          <div style={{ display: 'flex', gap: 8 }}>
            <label style={{ flex: 1 }}>
              <span className="sr-only">Workout</span>
              <select className="field" style={{ height: 40, fontSize: 14, padding: '0 14px', appearance: 'none' }} value={info.booked ?? workout} onChange={(e) => (info.booked ? game.bookGym(info.key, e.target.value as WorkoutId) : setWorkout(e.target.value as WorkoutId))}>
                {options.map((w) => (
                  <option key={w} value={w} style={{ color: '#0b0b12' }}>
                    {WORKOUTS[w].name} · ~{estMinutes(w, game.setsPerExercise)} min
                  </option>
                ))}
              </select>
            </label>
            {!info.booked && (
              <button type="button" className="pill pill--solid" style={{ height: 40 }} onClick={() => game.bookGym(info.key, workout)}>
                Book gym
              </button>
            )}
          </div>
        )}
      </div>

      <div className="divider" />

      <div style={{ display: 'grid', gap: 4 }}>
        <span className="label label--strong">Tasks</span>
        {tasks.length ? (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {tasks.map((t) => (
              <ItemRow key={t.id} item={t} showKind={false} badge={t.time ?? undefined} />
            ))}
          </ul>
        ) : (
          <span className="muted" style={{ fontSize: 13 }}>
            Nothing scheduled.
          </span>
        )}
        <form onSubmit={add} style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <label style={{ flex: 1 }}>
            <span className="sr-only">New task</span>
            <input className="field" style={{ height: 42, fontSize: 15 }} placeholder="Add a task…" value={text} onChange={(e) => setText(e.target.value)} />
          </label>
          <label>
            <span className="sr-only">Time (optional)</span>
            <input type="time" className="time-field" style={{ height: 42, fontSize: 14, width: 104 }} value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
          <button type="submit" className="pill pill--solid" style={{ height: 42 }} disabled={!text.trim()}>
            Add
          </button>
        </form>
      </div>
    </Glass>
  );
}

function Dots({ gymDone, gymBooked, tasks, inverted }: { gymDone: boolean; gymBooked: boolean; tasks: number; inverted?: boolean }) {
  return (
    <span style={{ display: 'flex', gap: 2, height: 5 }}>
      {gymDone && <span style={{ width: 5, height: 5, borderRadius: '50%', background: inverted ? 'var(--on-solid)' : 'var(--accent)' }} />}
      {!gymDone && gymBooked && <span style={{ width: 5, height: 5, borderRadius: '50%', boxShadow: `inset 0 0 0 1.5px ${inverted ? 'var(--on-solid)' : 'var(--accent)'}` }} />}
      {tasks > 0 && <span style={{ width: 5, height: 5, borderRadius: '50%', background: inverted ? 'var(--on-solid)' : 'var(--text)', opacity: 0.7 }} />}
    </span>
  );
}

function MonthView({ cursor, onPick }: { cursor: Date; onPick: (d: Date) => void }) {
  const info = useDayInfo();
  const today = new Date();
  const days = monthGrid(cursor.getFullYear(), cursor.getMonth());
  return (
    <Glass radius={28} padding={14}>
      <div role="grid" aria-label={cursor.toLocaleString('en', { month: 'long', year: 'numeric' })} style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4, textAlign: 'center' }}>
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="label" role="columnheader">
            {w}
          </span>
        ))}
        {days.map((d) => {
          const inMonth = d.getMonth() === cursor.getMonth();
          const isSel = sameDay(d, cursor);
          const isToday = sameDay(d, today);
          const x = info(d);
          return (
            <button
              key={d.toISOString()}
              type="button"
              role="gridcell"
              aria-selected={isSel}
              aria-label={`${d.toLocaleDateString('en', { weekday: 'long', day: 'numeric', month: 'long' })}${x.sessions.length ? ', workout done' : x.booked ? ', gym booked' : ''}${x.tasks.length ? `, ${x.tasks.length} tasks` : ''}`}
              onClick={() => onPick(d)}
              style={{
                height: 44,
                border: 0,
                borderRadius: '50%',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                lineHeight: 1,
                fontSize: 15,
                fontWeight: isToday ? 700 : 400,
                background: isSel ? 'var(--solid)' : 'transparent',
                color: isSel ? 'var(--on-solid)' : 'var(--text)',
                boxShadow: isToday && !isSel ? 'inset 0 0 0 1px var(--line)' : 'none',
                opacity: inMonth ? 1 : 0.3,
              }}
            >
              {d.getDate()}
              <Dots gymDone={x.sessions.length > 0} gymBooked={!!x.booked} tasks={x.tasks.length} inverted={isSel} />
            </button>
          );
        })}
      </div>
    </Glass>
  );
}

function YearView({ cursor, onPickMonth }: { cursor: Date; onPickMonth: (d: Date) => void }) {
  const info = useDayInfo();
  const today = new Date();
  const year = cursor.getFullYear();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 10 }}>
      {Array.from({ length: 12 }, (_, m) => {
        const days = monthGrid(year, m);
        const thisMonth = today.getFullYear() === year && today.getMonth() === m;
        return (
          <button
            key={m}
            type="button"
            className="glass"
            aria-label={`Open ${new Date(year, m, 1).toLocaleString('en', { month: 'long', year: 'numeric' })}`}
            onClick={() => onPickMonth(new Date(year, m, 1))}
            style={{ borderRadius: 18, padding: 10, display: 'grid', gap: 6, textAlign: 'left', color: 'var(--text)', outline: thisMonth ? '1px solid var(--accent)' : undefined, outlineOffset: -1 }}
          >
            <span style={{ fontSize: 13, fontWeight: 600 }}>{new Date(year, m, 1).toLocaleString('en', { month: 'short' })}</span>
            <span aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2 }}>
              {days.map((d) => {
                const inMonth = d.getMonth() === m;
                const x = info(d);
                const isToday = sameDay(d, today);
                const bg = !inMonth ? 'transparent' : x.sessions.length ? 'var(--accent)' : x.tasks.length ? 'var(--muted)' : 'var(--glass-active)';
                return (
                  <span
                    key={d.toISOString()}
                    style={{
                      aspectRatio: '1',
                      borderRadius: 2,
                      background: bg,
                      boxShadow: inMonth && x.booked && !x.sessions.length ? 'inset 0 0 0 1px var(--accent)' : isToday ? 'inset 0 0 0 1px var(--text)' : 'none',
                    }}
                  />
                );
              })}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default function Calendar() {
  const [view, setView] = useState<View>('month');
  const [cursor, setCursor] = useState(new Date());
  const today = new Date();

  const step = (dir: -1 | 1) => {
    if (view === 'day') setCursor((c) => addDays(c, dir));
    else if (view === 'month') setCursor((c) => {
      const d = new Date(c.getFullYear(), c.getMonth() + dir, 1);
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
      d.setDate(Math.min(c.getDate(), last));
      return d;
    });
    else setCursor((c) => new Date(c.getFullYear() + dir, c.getMonth(), Math.min(c.getDate(), 28)));
  };

  const title =
    view === 'year'
      ? String(cursor.getFullYear())
      : view === 'month'
        ? cursor.toLocaleString('en', { month: 'long', year: cursor.getFullYear() === today.getFullYear() ? undefined : 'numeric' })
        : cursor.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="screen">
      <TopBar
        left={
          <Link to="/plan" className="pill glass">
            ← Plan
          </Link>
        }
        right={
          <button type="button" className="pill glass" onClick={() => setCursor(new Date())} disabled={sameDay(cursor, today)}>
            Today
          </button>
        }
      />

      <div className="row">
        <h1 className="title" style={{ fontSize: 34 }}>
          {title}
        </h1>
        <span style={{ display: 'flex', gap: 6 }}>
          <button type="button" aria-label={`Previous ${view}`} className="icon-btn icon-btn--sm glass" onClick={() => step(-1)}>
            ←
          </button>
          <button type="button" aria-label={`Next ${view}`} className="icon-btn icon-btn--sm glass" onClick={() => step(1)}>
            →
          </button>
        </span>
      </div>

      <Segmented<View>
        label="Calendar view"
        value={view}
        onChange={setView}
        options={[
          { value: 'day', label: 'Day' },
          { value: 'month', label: 'Month' },
          { value: 'year', label: 'Year' },
        ]}
      />

      {view === 'year' && (
        <YearView
          cursor={cursor}
          onPickMonth={(d) => {
            setCursor(d);
            setView('month');
          }}
        />
      )}
      {view === 'month' && <MonthView cursor={cursor} onPick={setCursor} />}
      {view !== 'year' && <DayAgenda key={dayKey(cursor)} date={cursor} />}

      <span className="label label--faint" style={{ textAlign: 'center' }}>
        ● workout done · ○ gym booked · <span style={{ opacity: 0.7 }}>●</span> tasks
      </span>
    </div>
  );
}
