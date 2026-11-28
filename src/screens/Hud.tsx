import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DotBar, DotDome, Glass, Hero, Switch, XpBar } from '../components/primitives';
import { PlanIcon } from '../components/Icons';
import { ProfilePill, SettingsButton, TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { dayKey, duration, minutesNow } from '../lib/time';
import { EFFORT_LABEL, energyStrategy } from '../lib/priority';
import { fmt } from '../lib/fuel';
import { goalProgress } from '../lib/bodySkills';
import { TREES, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { estMinutes, readiness, suggestFor, WORKOUTS, type WorkoutId } from '../lib/workouts';

const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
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

/** Today's gym: what you booked, otherwise the split's suggestion. */
function useTodayGym(): { id: WorkoutId; booked: boolean } {
  const { split, trained, gymPlans } = useGame();
  const booked = gymPlans[dayKey()];
  return booked ? { id: booked, booked: true } : { id: suggestFor(split, new Date(), trained), booked: false };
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
        <span className="label">{energyStrategy(energy)}</span>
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

      <div className="divider" />

      <div className="row">
        <label htmlFor="free-until" className="label label--strong" style={{ whiteSpace: 'nowrap' }}>
          Free until
        </label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="muted" style={{ fontSize: 13, textAlign: 'right' }}>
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

/** Glass tile that links somewhere. */
function Tile({ to, label, children }: { to: string; label: string; children: ReactNode }) {
  return (
    <Link to={to} className="glass" style={{ borderRadius: 24, padding: 14, textDecoration: 'none', color: 'var(--text)', display: 'grid', gap: 10, alignContent: 'start' }}>
      <span className="label label--strong">{label}</span>
      {children}
    </Link>
  );
}

function StreakTile() {
  const { streak, bestStreak } = useGame();
  return (
    <Tile to="/profile" label="Daily streak">
      <div className="row row--baseline" style={{ justifyContent: 'flex-start', gap: 6 }}>
        <div className="big" style={{ fontSize: 36 }}>
          {streak}
        </div>
        <span className="label">days · best {Math.max(streak, bestStreak)}</span>
      </div>
      <DotBar value={Math.min(1, streak / 7)} color="var(--accent)" label="Week streak progress" />
    </Tile>
  );
}

function GymTile() {
  const game = useGame();
  const { id, booked } = useTodayGym();
  return (
    <Hero tone="blue" radius={24} padding={14}>
      <div className="row">
        <span className="label label--strong">Gym today</span>
        <Switch checked={booked || game.trainedToday} onChange={game.setGymToday} label="Book the gym for today" />
      </div>
      <div className="big" style={{ fontSize: 28 }}>
        {WORKOUTS[id].name}
      </div>
      <span className="label label--strong">{game.trainedToday ? 'Done today ✓' : booked ? `Booked · ${readiness(id, game.trained)}% ready` : 'Not booked · suggested'}</span>
    </Hero>
  );
}

function FuelTile() {
  const { totals, targets } = useGame();
  return (
    <Tile to="/body/fuel" label="Fuel today">
      <div className="row row--baseline" style={{ justifyContent: 'flex-start', gap: 6 }}>
        <div className="big" style={{ fontSize: 28 }}>
          {fmt(totals.kcal)}
        </div>
        <span className="label">/ {fmt(targets.kcal)} kcal</span>
      </div>
      <DotBar value={totals.protein / targets.protein} color="var(--lime)" height={10} label="Protein progress" />
      <span className="label">
        Protein {Math.round(totals.protein)} / {targets.protein} g
      </span>
    </Tile>
  );
}

function WeightTile() {
  const game = useGame();
  return (
    <Tile to="/profile" label="Weight">
      <div className="row row--baseline" style={{ justifyContent: 'flex-start', gap: 6 }}>
        <div className="big" style={{ fontSize: 28 }}>
          {game.fuelGoal.nowKg}
        </div>
        <span className="label">→ {game.fuelGoal.goalKg} kg</span>
      </div>
      <DotBar value={goalProgress(game.bodyStats)} color="var(--ember)" height={10} label="Progress to goal weight" />
      <span className="label">{Math.round(goalProgress(game.bodyStats) * 100)}% of the way</span>
    </Tile>
  );
}

function MindTile() {
  const { items } = useGame();
  const open = (k: string) => items.filter((i) => i.kind === k && !i.done).length;
  const cells: [string, number][] = [
    ['Tasks', open('tasks')],
    ['Ideas', open('ideas')],
    ['Notes', open('notes')],
    ['Worries', open('worries')],
  ];
  return (
    <Tile to="/mind" label="Mind">
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, textAlign: 'center' }}>
        {cells.map(([l, n]) => (
          <div key={l} style={{ display: 'grid', gap: 2 }}>
            <div className="big" style={{ fontSize: 24 }}>
              {n}
            </div>
            <span className="label">{l}</span>
          </div>
        ))}
      </div>
    </Tile>
  );
}

function XpTile() {
  const { xp } = useGame();
  return (
    <Tile to="/skills" label="Levels">
      {(['body', 'mind', 'grit'] as const).map((t) => (
        <XpBar key={t} name={`${TREES[t].name} · LV ${Math.floor(xp[t] / XP_PER_LEVEL) + 1}`} color={TREES[t].color} current={xpIntoLevel(xp[t])} max={XP_PER_LEVEL} />
      ))}
    </Tile>
  );
}

const grid2 = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 } as const;

function PhoneHud() {
  const navigate = useNavigate();
  return (
    <div className="screen">
      <TopBar left={<ProfilePill />} right={<SettingsButton />} />
      <EnergyCard />
      <UpNext />
      <div style={{ display: 'flex', gap: 10 }}>
        <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/plan')}>
          Get me started
        </button>
        <button type="button" aria-label="Open plan" className="icon-btn glass" onClick={() => navigate('/plan')}>
          <PlanIcon />
        </button>
      </div>
      <div style={grid2}>
        <StreakTile />
        <GymTile />
        <FuelTile />
        <WeightTile />
      </div>
      <MindTile />
      <XpTile />
    </div>
  );
}

function DesktopHud() {
  const game = useGame();
  const navigate = useNavigate();
  const { id, booked } = useTodayGym();
  const w = WORKOUTS[id];
  const start = () => {
    if (!game.active) game.startSession(id, booked);
    navigate('/body/session');
  };
  return (
    <div className="hud-grid">
      <div>
        <EnergyCard />
        <UpNext />
        <div style={{ display: 'flex', gap: 10 }}>
          <button type="button" className="btn btn--primary" onClick={() => navigate('/plan')}>
            Get me started
          </button>
          <button type="button" className="btn btn--ghost glass" onClick={() => navigate('/plan')}>
            Open plan
          </button>
        </div>
        <div style={grid2}>
          <FuelTile />
          <WeightTile />
        </div>
        <MindTile />
      </div>
      <div>
        <Hero tone="blue" padding={20}>
          <div className="row">
            <span className="label label--strong">{game.trainedToday ? 'Done today ✓' : booked ? 'Booked today' : 'Not booked · suggested'}</span>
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
        <div style={grid2}>
          <StreakTile />
          <GymTile />
        </div>
        <XpTile />
      </div>
    </div>
  );
}

export default function Hud({ desktop }: { desktop: boolean }) {
  return desktop ? <DesktopHud /> : <PhoneHud />;
}
