import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DotBar, DotDome, Glass, Hero, LevelPill, Switch } from '../components/primitives';
import { PlanIcon } from '../components/Icons';
import { SettingsButton, TopBar } from '../components/Shell';
import { MIND_DAILY_LIMIT, useGame } from '../state/game';
import { useUi } from '../state/ui';
import { clock, duration, minutesNow, shortClock } from '../lib/time';
import { SPLITS, splitFor } from '../lib/training';

const ENERGY = ['Drained', 'Low', 'Okay', 'Good', 'Charged'];
const DAY_END = 23 * 60;
const STEPS = ['Energy', 'Time', 'Fixed', 'Build'];

function useNow() {
  const [now, setNow] = useState(minutesNow);
  useEffect(() => {
    const id = setInterval(() => setNow(minutesNow()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function EnergyCard() {
  const { energy, setEnergy, freeUntil, setFreeUntil } = useGame();
  const now = Math.min(useNow(), DAY_END - 10);
  const until = Math.max(now, Math.min(DAY_END, freeUntil));
  const span = DAY_END - now;
  const pos = span > 0 ? (until - now) / span : 0;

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

      <div className="divider" />

      <div style={{ display: 'grid', gap: 8 }}>
        <div className="row row--baseline">
          <span className="label label--strong">Free until</span>
          <span style={{ fontSize: 13 }}>
            {clock(until)} · {duration(until - now)}
          </span>
        </div>
        <div className="timeline">
          <div className="timeline__track" />
          <div className="timeline__fill" style={{ width: `${pos * 100}%` }} />
          <span className="timeline__thumb" style={{ left: `${pos * 100}%` }} />
          <input
            type="range"
            aria-label="Free until"
            aria-valuetext={clock(until)}
            min={now}
            max={DAY_END}
            step={10}
            value={until}
            onChange={(e) => setFreeUntil(Number(e.target.value))}
          />
        </div>
        <div className="row">
          <span className="label">Now</span>
          <span className="label">{shortClock(until)}</span>
          <span className="label">11pm</span>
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
  const split = SPLITS[splitFor(new Date())];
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
            {split.name}
          </div>
          <span className="label label--strong">100% ready</span>
        </Hero>
      </div>
    </div>
  );
}

function DesktopHud() {
  const game = useGame();
  const { open } = useUi();
  const navigate = useNavigate();
  const code = splitFor(new Date());
  const split = SPLITS[code];
  return (
    <div className="hud-grid">
      <div>
        <EnergyCard />
        <Steps />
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
            <span className="label label--strong">Gym today</span>
            <span className="label label--strong">{code === 'RS' ? 'Rest day' : `~${split.minutes} min`}</span>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center' }}>
            <DotDome width={150} />
            <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 4 }}>
              <div className="big" style={{ fontSize: 44 }}>
                {split.name}
              </div>
              <span className="muted">100% ready · up to +{split.maxXp} XP</span>
            </div>
          </div>
          <button type="button" className="btn btn--primary btn--block" disabled={code === 'RS'} onClick={() => open({ kind: 'session', split: code })}>
            Start workout
          </button>
        </Hero>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <StreakTile big={40} />
          <Hero tone="magenta" radius={26} padding={16}>
            <span className="label label--strong">Mind</span>
            <div className="big" style={{ fontSize: 40 }}>
              {Math.max(0, MIND_DAILY_LIMIT - game.mindToday)}
            </div>
            <span className="label label--strong">entries left</span>
          </Hero>
        </div>
      </div>
    </div>
  );
}

export default function Hud({ desktop }: { desktop: boolean }) {
  return desktop ? <DesktopHud /> : <PhoneHud />;
}
