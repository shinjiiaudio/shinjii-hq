import { useState, type FormEvent, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { ArcDots } from '../components/ArcDots';
import { DumbbellIcon, ForkIcon, PlusIcon, SwapIcon } from '../components/Icons';
import { DotBar, DotDome, Glass, Hero } from '../components/primitives';
import { PROTEIN_BONUS_XP, useGame, type MealKey } from '../state/game';
import { useUi } from '../state/ui';
import { fmt } from '../lib/fuel';
import { addDays, sameDay, weekdayMon } from '../lib/time';
import { MUSCLES, SPLITS, splitFor, TRAINABLE, type SplitCode } from '../lib/training';

function BodyTopBar({ right }: { right: ReactNode }) {
  return (
    <div className="topbar">
      <nav aria-label="Body" className="subnav glass">
        <NavLink to="/body" end>
          <DumbbellIcon />
          Training
        </NavLink>
        <NavLink to="/body/fuel">
          <ForkIcon />
          Fuel
        </NavLink>
      </nav>
      {right}
    </div>
  );
}

/* ---------------- Training ---------------- */

export function Training() {
  const { open } = useUi();
  const today = new Date();
  const monday = addDays(today, -weekdayMon(today));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const planned = splitFor(today);
  const [code, setCode] = useState<SplitCode>(planned === 'RS' ? 'PU' : planned);
  const split = SPLITS[code];

  const swap = () => setCode((c) => TRAINABLE[(Math.max(0, TRAINABLE.indexOf(c)) + 1) % TRAINABLE.length]);

  return (
    <div className="screen">
      <BodyTopBar right={<span className="pill pill--xs glass">PPL</span>} />

      <ol aria-label="This week" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
        {week.map((d) => {
          const isToday = sameDay(d, today);
          const past = d < today && !isToday;
          return (
            <li
              key={d.toISOString()}
              aria-current={isToday ? 'date' : undefined}
              className={isToday ? undefined : 'glass'}
              style={{
                display: 'grid',
                justifyItems: 'center',
                gap: 4,
                padding: '8px 0',
                borderRadius: 16,
                opacity: past ? 0.45 : 1,
                ...(isToday ? { background: 'var(--solid)', color: 'var(--on-solid)' } : {}),
              }}
            >
              <span style={{ fontSize: 9, opacity: 0.7 }}>{d.toLocaleDateString('en', { weekday: 'narrow' })}</span>
              <span className="heavy" style={{ fontSize: 15 }}>
                {d.getDate()}
              </span>
              <span style={{ fontSize: 9 }}>{splitFor(d)}</span>
            </li>
          );
        })}
      </ol>

      <Hero tone="blue">
        <div className="row">
          <span className="label label--strong">{code === planned ? 'Best match today' : 'Swapped in'}</span>
          <span className="label label--strong">~{split.minutes} min</span>
        </div>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 2, marginTop: -4 }}>
          <DotDome width={120} />
          <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 4 }}>
            <div className="big" style={{ fontSize: 40 }}>
              {split.name}
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              100% ready · up to +{split.maxXp} XP
            </span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
          <button type="button" className="btn btn--primary btn--block" onClick={() => open({ kind: 'session', split: code })}>
            Start workout
          </button>
          <button type="button" aria-label="Swap workout" className="icon-btn glass" onClick={swap}>
            <SwapIcon />
          </button>
        </div>
      </Hero>

      <Glass radius={26}>
        <div className="stack">
          <div className="row">
            <span className="label label--strong">Recovery</span>
            <span className="label">0 / 3 lifts</span>
          </div>
          {MUSCLES.map((m) => (
            <div key={m} style={{ display: 'grid', gridTemplateColumns: '82px minmax(0,1fr) 34px', gap: 10, alignItems: 'center' }}>
              <span className="label">{m}</span>
              <DotBar value={1} color="var(--accent)" height={10} label={`${m} recovery`} />
              <span style={{ fontSize: 11, textAlign: 'right' }}>100</span>
            </div>
          ))}
        </div>
      </Glass>
    </div>
  );
}

/* ---------------- Fuel ---------------- */

const MEALS: { key: MealKey; label: string; hint: string }[] = [
  { key: 'breakfast', label: 'Breakfast', hint: 'Nothing logged' },
  { key: 'lunch', label: 'Lunch', hint: 'Nothing logged' },
  { key: 'dinner', label: 'Dinner', hint: 'Nothing logged' },
  { key: 'snacks', label: 'Snacks', hint: 'Protein shake, fruit…' },
];

const mealForNow = (): MealKey => {
  const h = new Date().getHours();
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 21 ? 'dinner' : 'snacks';
};

function LogForm({ meal, onDone }: { meal: MealKey; onDone: () => void }) {
  const { logFood } = useGame();
  const [f, setF] = useState({ name: '', kcal: '', protein: '', carbs: '', fat: '' });
  const num = (v: string) => Math.max(0, Number(v) || 0);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.name.trim() && !f.kcal) return;
    logFood(meal, { name: f.name.trim() || 'Food', kcal: num(f.kcal), protein: num(f.protein), carbs: num(f.carbs), fat: num(f.fat) });
    onDone();
  };
  const small = { height: 40, padding: '0 12px', fontSize: 14, borderRadius: 14 };
  return (
    <form onSubmit={submit} style={{ display: 'grid', gap: 8, padding: '4px 0 12px' }}>
      <label>
        <span className="sr-only">Food</span>
        <input autoFocus className="field" style={small} placeholder="What did you eat?" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </label>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0,1fr))', gap: 6 }}>
        {(['kcal', 'protein', 'carbs', 'fat'] as const).map((k) => (
          <label key={k} style={{ display: 'grid', gap: 2 }}>
            <span className="label" style={{ fontSize: 10 }}>
              {k === 'kcal' ? 'kcal' : `${k[0].toUpperCase()}${k.slice(1)} g`}
            </span>
            <input className="field" style={small} inputMode="decimal" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="submit" className="btn btn--primary btn--block" style={{ height: 40 }}>
          Add
        </button>
        <button type="button" className="btn btn--ghost glass" style={{ height: 40 }} onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function Fuel() {
  const game = useGame();
  const { open } = useUi();
  const [logging, setLogging] = useState<MealKey | null>(null);
  const t = game.targets;
  const eaten = game.totals;
  const togo = Math.max(0, t.kcal - eaten.kcal);
  const macros = [
    { name: 'Protein', color: 'var(--lime)', value: eaten.protein, target: t.protein },
    { name: 'Carbs', color: 'var(--sky)', value: eaten.carbs, target: t.carbs },
    { name: 'Fat', color: 'var(--violet)', value: eaten.fat, target: t.fat },
  ];

  return (
    <div className="screen">
      <BodyTopBar
        right={
          <button type="button" className="pill pill--solid" onClick={() => setLogging(mealForNow())}>
            + Log
          </button>
        }
      />

      <Hero tone="ember">
        <div className="row">
          <span className="label label--strong">Today</span>
          <button
            type="button"
            onClick={() => open({ kind: 'fuelGoal' })}
            className="pill pill--xs"
            style={{ height: 28, padding: '0 12px', background: 'rgba(0,0,0,.25)', border: '1px solid rgba(255,255,255,.25)' }}
          >
            {game.fuelGoal.nowKg} → {game.fuelGoal.goalKg} kg ✎
          </button>
        </div>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '4px 0' }}>
          <div className="big" style={{ fontSize: 56 }}>
            {fmt(eaten.kcal)}
          </div>
          <span className="muted" style={{ fontSize: 13 }}>
            of {fmt(t.kcal)} kcal · {fmt(togo)} to go
          </span>
        </div>
        <ArcDots progress={eaten.kcal / t.kcal} />
      </Hero>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 10 }}>
        {macros.map((m) => (
          <Glass key={m.name} radius={22} padding={12}>
            <div style={{ display: 'grid', gap: 8 }}>
              <span className="label" style={{ color: m.color }}>
                {m.name}
              </span>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                <div className="big" style={{ fontSize: 26 }}>
                  {Math.round(m.value)}
                </div>
                <span className="muted" style={{ fontSize: 12 }}>
                  / {m.target}g
                </span>
              </div>
              <DotBar value={m.value / m.target} color={m.color} height={10} label={`${m.name} progress`} />
            </div>
          </Glass>
        ))}
      </div>

      <Glass radius={26} padding="14px 16px">
        <div className="row" style={{ paddingBottom: 4 }}>
          <span className="label label--strong">Meals</span>
          <span className="label">Meal prep</span>
        </div>
        {MEALS.map((meal, i) => {
          const items = game.meals[meal.key];
          const kcal = items.reduce((s, f) => s + f.kcal, 0);
          return (
            <div key={meal.key} style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>
              <div className="list-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 15 }}>{meal.label}</div>
                  <div className="muted" style={{ fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {items.length ? items.map((f) => f.name).join(', ') : meal.hint}
                  </div>
                </div>
                <span className="muted" style={{ fontSize: 12 }}>
                  {fmt(kcal)} kcal
                </span>
                <button type="button" aria-label={`Add to ${meal.label}`} className="icon-btn icon-btn--sm glass" onClick={() => setLogging(logging === meal.key ? null : meal.key)}>
                  <PlusIcon />
                </button>
              </div>
              {logging === meal.key && <LogForm meal={meal.key} onDone={() => setLogging(null)} />}
            </div>
          );
        })}
      </Glass>

      <span className="label label--faint" style={{ textAlign: 'center' }}>
        Targets set from your goal · hit protein for +{PROTEIN_BONUS_XP} XP
      </span>
    </div>
  );
}
