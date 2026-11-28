import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DotBar, DotDome, Glass, Hero, LevelPill, Switch } from '../components/primitives';
import { PlanIcon } from '../components/Icons';
import { SettingsButton, TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { duration, minutesNow } from '../lib/time';
import { EFFORT_LABEL, energyStrategy } from '../lib/priority';
import { dayName, estMinutes, plannedFor, readiness, splitWorkouts, WORKOUTS, type WorkoutId } from '../lib/workouts';

const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
const STEPS = ['Energy', 'Time', 'Fixed', 'Build'];
const DAY_END = 23 * 60 + 59;

function useNow() {
  const [now, setNow] = useState(minutesNow);
  useEffect(() => {
    const id = setInterval(() => setNow(minutesNow()), 30_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const toHHMM = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const fromHHMM = (s: string) => {
  const [h, m] = s.split(':').map(Number);
  return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : null;
};

/** Today's planned workout for the chosen split (best-ready one on rest days). */
function useTodayWorkout(): { id: WorkoutId; rest: boolean } {
  const { split, trained } = useGame();
  const planned = plannedFor(split, new Date());
  if (planned !== 'rest') return { id: planned, rest: false };
  const best = splitWorkouts(split).sort((a, b) => readiness(b, trained) - readiness(a, trained))[0];
  return { id: best, rest: true };
}

function EnergyCard() {
  const { energy, setEnergy, freeUntil, setFreeUntil } = useGame();
  const now = useNow();
  const until = Math.max(now, Math.min(DAY_END, freeUntil));

  return (
    <Glass radius={26} style={{ display: 'grid', gap: 14 }}>
      <div className="row" style={{ alignItems: 'flex-end' }}>
        <div style={{ display: 'grid', gap: 4 }}>
          <span className="label label--strong">Energy</span>
          <div className="big" style={{ fontSize: 30 }}>
            {ENERGY[energy - 1]}
          </div>
        </div>
        <span className="label">{energy} / 5</span>
      </div>

      <div role="radiogroup" aria-label="Energy level" style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 128 }}>
        {ENERGY.map((name, i) => {
          const on = i < energy;
          return (
            <button
              key={name}
              type="button"
              role="radio"
              aria-checked={i + 1 === energy}
              aria-label={name}
              onClick={() => setEnergy(i + 1)}
              style={{
                flex: 1,
                height: 38 + i * 22,
                borderRadius: 14,
                border: '1px solid var(--line)',
                background: on ? 'linear-gradient(180deg,#ffffff,#cfd6ff)' : 'var(--glass-active)',
                boxShadow: i + 1 === energy ? '0 0 calc(26px * var(--glow)) rgba(200,210,255,.35)' : 'none',
                transition: 'background .2s, box-shadow .2s',
              }}
            />
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 8 }} aria-hidden="true">
        {ENERGY.map((name, i) => (
          <span key={name} className="label" style={{ flex: 1, textAlign: 'center', fontSize: 9, color: i + 1 === energy ? 'var(--text)' : 'var(--faint)' }}>
            {name}
          </span>
        ))}
      </div>
      <span className="label" style={{ textAlign: 'center' }}>
        {energyStrategy(energy)}
      </span>

      <div className="divider" />

      <div className="row">
        <label htmlFor="free-until" className="label label--strong">
          Free until
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="muted" style={{ fontSize: 13 }}>
            {duration(until - now)} from now
          </span>
          <input
            id="free-until"
            type="time"
            className="time-field"
            min={toHHMM(now)}
            value={toHHMM(until)}
            onChange={(e) => {
              const m = fromHHMM(e.target.value);
              if (m !== null) setFreeUntil(m);
            }}
          />
        </div>
      </div>
    </Glass>
  );
}

function Steps() {
  return (
    <ol aria-label="Planning steps" className="row" style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {STEPS.map((s, i) => (
        <li key={s} aria-current={i === 0 ? 'step' : undefined} style={{ fontSize: 13, fontWeight: 500, color: i === 0 ? 'var(--text)' : 'var(--faint)' }}>
          {s}
        </li>
      ))}
    </ol>
  );
}

/** Top task for current energy. */
function UpNext() {
  const { planOpen } = useGame();
  const top = planOpen[0];
  if (!top) return null;
  return (
    <Link to="/plan" className="glass" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderRadius: 22, textDecoration: 'none' }}>
      <span className="label" style={{ color: 'var(--accent)' }}>
        Up next
      </span>
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{top.text}</span>
      <span className={`effort effort--${top.effort}`}>{EFFORT_LABEL[top.effort]}</span>
    </Link>
  );
}

function StreakTile({ big = 36 }: { big?: number }) {
  const { streak } = useGame();
  return (
    <Glass radius={big > 36 ? 26 : 24} padding={big > 36 ? 16 : 14}>
      <div className="stack">
        <span className="label label--strong">Daily streak</span>
        <div className="row row--baseline" style={{ justifyContent: 'flex-start', gap: 6 }}>
          <div className="big" style={{ fontSize: big }}>
            {streak}
          </div>
          <span className="label">days</span>
        </div>
        <DotBar value={Math.min(1, streak / 7)} color="var(--accent)" label="Week streak progress" />
      </div>
    </Glass>
  );
}

function PhoneHud() {
  const game = useGame();
  const navigate = useNavigate();
  const { id, rest } = useTodayWorkout();
  return (
    <div className="screen">
      <TopBar
        right={
          <>
            <SettingsButton />
            <LevelPill level={game.overallLevel} />
          </>
        }
      />
      <EnergyCard />
      <Steps />
      <UpNext />
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/plan')}>
          Get me started
        </button>
        <button type="button" aria-label="Open plan" className="icon-btn glass" onClick={() => navigate('/plan')}>
          <PlanIcon />
        </button>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <StreakTile />
        <Hero tone="blue" radius={24} padding={14}>
          <div className="row">
            <span className="label label--strong">Gym today</span>
            <Switch checked={game.gymToday} onChange={game.setGymToday} label="Going to the gym today" />
          </div>
          <div className="big" style={{ fontSize: 28 }}>
            {rest ? dayName('rest') : WORKOUTS[id].name}
          </div>
          <span className="label label--strong">{rest ? `or ${WORKOUTS[id].name}` : `${readiness(id, game.trained)}% ready`}</span>
        </Hero>
      </div>
    </div>
  );
}

function DesktopHud() {
  const game = useGame();
  const navigate = useNavigate();
  const { id, rest } = useTodayWorkout();
  const w = WORKOUTS[id];
  const start = () => {
    if (!game.active) game.startSession(id, !rest);
    navigate('/body/session');
  };
  return (
    <div className="hud-grid">
      <div>
        <EnergyCard />
        <Steps />
        <UpNext />
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn--primary" onClick={() => navigate('/plan')}>
            Get me started
          </button>
          <button type="button" className="btn btn--ghost glass" onClick={() => navigate('/plan')}>
            Open plan
          </button>
        </div>
      </div>
      <div>
        <Hero tone="blue" padding={20}>
          <div className="row">
            <span className="label label--strong">{rest ? 'Rest day · or train anyway' : 'Gym today'}</span>
            <span className="label label--strong">~{estMinutes(id, game.setsPerExercise)} min</span>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center' }}>
            <DotDome width={150} />
            <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 4 }}>
              <div className="big" style={{ fontSize: 44 }}>
                {w.name}
              </div>
              <span className="muted">
                {w.muscles.join(' · ')} · {readiness(id, game.trained)}% ready
              </span>
            </div>
          </div>
          <button type="button" className="btn btn--primary btn--block" onClick={start}>
            {game.active ? 'Resume workout' : 'Start workout'}
          </button>
        </Hero>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <StreakTile big={40} />
          <Hero tone="magenta" radius={26} padding={16}>
            <span className="label label--strong">Mind</span>
            <div className="big" style={{ fontSize: 40 }}>
              {game.openTasks}
            </div>
            <span className="label label--strong">open tasks</span>
          </Hero>
        </div>
      </div>
    </div>
  );
}

export default function Hud({ desktop }: { desktop: boolean }) {
  return desktop ? <DesktopHud /> : <PhoneHud />;
}
