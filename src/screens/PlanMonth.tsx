import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Glass } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { addDays, sameDay, weekdayMon } from '../lib/time';
import { useGame } from '../state/game';
import { dayName as workoutName, estMinutes, plannedFor, type DayId } from '../lib/workouts';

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

export default function PlanMonth() {
  const game = useGame();
  const splitFor = (d: Date): DayId => plannedFor(game.split, d);
  const today = new Date();
  const [selected, setSelected] = useState(today);
  const days = monthGrid(today.getFullYear(), today.getMonth());
  const weekAhead = addDays(today, 7);

  const code = splitFor(selected);
  const isToday = sameDay(selected, today);
  const dayName = isToday ? 'Today' : selected.toLocaleDateString('en', { weekday: 'short', day: 'numeric', month: 'short' });

  return (
    <div className="screen">
      <TopBar
        right={
          <Link to="/plan" className="pill glass">
            Today
          </Link>
        }
      />
      <h1 className="title" style={{ fontSize: 34 }}>
        {today.toLocaleString('en', { month: 'long' })}
      </h1>

      <Glass radius={28} padding={14}>
        <div role="grid" aria-label="Month" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 4, textAlign: 'center' }}>
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="label" role="columnheader">
              {w}
            </span>
          ))}
          {days.map((d) => {
            const inMonth = d.getMonth() === today.getMonth();
            const isSel = sameDay(d, selected);
            const upcomingGym = d > today && d <= weekAhead && splitFor(d) !== 'rest';
            const todayGym = sameDay(d, today) && splitFor(d) !== 'rest';
            const dot = isSel ? (todayGym || upcomingGym ? 'var(--on-solid)' : 'transparent') : upcomingGym || todayGym ? 'var(--accent)' : 'transparent';
            return (
              <button
                key={d.toISOString()}
                type="button"
                role="gridcell"
                aria-selected={isSel}
                aria-label={d.toLocaleDateString('en', { weekday: 'long', day: '2-digit', month: 'long' })}
                onClick={() => setSelected(d)}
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
                  background: isSel ? 'var(--solid)' : 'transparent',
                  color: isSel ? 'var(--on-solid)' : 'var(--text)',
                  opacity: inMonth ? 1 : 0.3,
                }}
              >
                {d.getDate()}
                <span style={{ width: 4, height: 4, borderRadius: '50%', background: dot }} />
              </button>
            );
          })}
        </div>
      </Glass>

      <Glass radius={24}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 10,
              height: 10,
              borderRadius: '50%',
              background: code === 'rest' ? 'var(--faint)' : 'var(--accent)',
              boxShadow: code === 'rest' ? 'none' : '0 0 calc(14px * var(--glow)) var(--accent)',
            }}
          />
          <div style={{ flex: 1 }}>
            <div className="label">
              {dayName} · {code === 'rest' ? 'rest day' : 'gym planned'}
            </div>
            <div style={{ fontSize: 18, fontWeight: 600 }}>{workoutName(code)}</div>
          </div>
          {code !== 'rest' && <span className="muted" style={{ fontSize: 12 }}>~{estMinutes(code, game.setsPerExercise)} min</span>}
        </div>
      </Glass>
    </div>
  );
}
