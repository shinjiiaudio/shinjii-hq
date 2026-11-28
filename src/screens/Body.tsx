import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { ArcDots } from '../components/ArcDots';
import { CheckIcon, DumbbellIcon, ForkIcon, PlusIcon, SwapIcon } from '../components/Icons';
import { DotBar, DotDome, Glass, Hero, Segmented } from '../components/primitives';
import { PROTEIN_BONUS_XP, useGame, type MealKey } from '../state/game';
import { useUi } from '../state/ui';
import { fmt } from '../lib/fuel';
import { addDays, dayKey, sameDay, weekdayMon } from '../lib/time';
import {
  dayShort,
  estMinutes,
  fmtWeight,
  isBodyweight,
  MUSCLES,
  suggestFor,
  readiness,
  recoveryPct,
  SPLIT_IDS,
  SPLIT_TEMPLATES,
  splitWorkouts,
  weightStep,
  WORKOUTS,
  type SplitId,
  type WorkoutId,
} from '../lib/workouts';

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

export function useTick(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

export const clockOf = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(s / 3600);
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

/* ---------------- Training ---------------- */

function SplitPicker() {
  const { split, setSplit } = useGame();
  return (
    <label className="pill pill--xs glass select-pill">
      <span className="sr-only">Training split</span>
      <select value={split} onChange={(e) => setSplit(e.target.value as SplitId)}>
        {SPLIT_IDS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <span aria-hidden="true">▾</span>
    </label>
  );
}

export function Training() {
  const game = useGame();
  const navigate = useNavigate();
  const now = useTick(30_000);
  const today = new Date();
  const monday = addDays(today, -weekdayMon(today));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  // Only calendar bookings count as planned; the split just suggests.
  const booked = game.gymPlans[dayKey(today)] ?? null;
  const suggested = suggestFor(game.split, today, game.trained);
  const options = splitWorkouts(game.split).sort((a, b) => readiness(b, game.trained) - readiness(a, game.trained));
  const [pick, setPick] = useState<WorkoutId | null>(null);
  const id: WorkoutId = pick ?? booked ?? suggested;
  const w = WORKOUTS[id];
  const ready = readiness(id, game.trained);
  const maxXp = w.ex.length * game.setsPerExercise * 10 + 50 + w.ex.length * 15 + (id === booked ? 25 : 0) + 10;
  const trainedDays = new Set(game.sessions.map((s) => s.day));

  const swap = () => setPick(options[(options.indexOf(id) + 1) % options.length]);
  const start = () => {
    game.startSession(id, id === booked);
    navigate('/body/session');
  };

  return (
    <div className="screen">
      <BodyTopBar right={<SplitPicker />} />

      <ol aria-label="This week" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0,1fr))', gap: 6 }}>
        {week.map((d, i) => {
          const isToday = sameDay(d, today);
          const past = d < today && !isToday;
          const did = trainedDays.has(dayKey(d));
          const bookedDay = game.gymPlans[dayKey(d)];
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
                opacity: past && !did ? 0.45 : 1,
                ...(isToday ? { background: 'var(--solid)', color: 'var(--on-solid)' } : {}),
              }}
            >
              <span style={{ fontSize: 9, opacity: 0.7 }}>{d.toLocaleDateString('en', { weekday: 'narrow' })}</span>
              <span className="heavy" style={{ fontSize: 15 }}>
                {d.getDate()}
              </span>
              <span style={{ fontSize: 9, fontWeight: bookedDay ? 700 : 400, opacity: did || bookedDay ? 1 : 0.5 }}>
                {did ? '✓' : bookedDay ? dayShort(bookedDay) : dayShort(SPLIT_TEMPLATES[game.split][i])}
              </span>
            </li>
          );
        })}
      </ol>

      {game.active ? (
        <Hero tone="blue">
          <div className="row">
            <span className="label label--strong">In progress</span>
            <span className="label label--strong">{clockOf(now - game.active.startedAt)}</span>
          </div>
          <div className="big" style={{ fontSize: 40, textAlign: 'center', padding: '12px 0' }}>
            {WORKOUTS[game.active.id].name}
          </div>
          <button type="button" className="btn btn--primary btn--block" onClick={() => navigate('/body/session')}>
            Resume workout
          </button>
        </Hero>
      ) : (
        <Hero tone="blue">
          <div className="row">
            <span className="label label--strong">{game.trainedToday ? 'Trained today ✓ · go again?' : id === booked ? 'Booked today' : pick ? 'Swapped in' : `Suggested by ${game.split}`}</span>
            <span className="label label--strong">~{estMinutes(id, game.setsPerExercise)} min</span>
          </div>
          <div style={{ display: 'grid', justifyItems: 'center', gap: 2, marginTop: -4 }}>
            <DotDome width={120} />
            <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 4 }}>
              <div className="big" style={{ fontSize: 40 }}>
                {w.name}
              </div>
              <span className="muted" style={{ fontSize: 13 }}>
                {w.muscles.join(' · ')} · {ready}% ready · up to +{maxXp} XP
              </span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <button type="button" className="btn btn--primary btn--block" onClick={start}>
              Start workout
            </button>
            <button type="button" aria-label="Swap workout" className="icon-btn glass" onClick={swap}>
              <SwapIcon />
            </button>
          </div>
        </Hero>
      )}

      <Glass radius={26}>
        <div className="stack">
          <div className="row">
            <span className="label label--strong">Recovery</span>
            <span className="label">Based on your last sessions</span>
          </div>
          {MUSCLES.map((m) => {
            const pct = recoveryPct(game.trained[m], now);
            return (
              <div key={m} style={{ display: 'grid', gridTemplateColumns: '82px minmax(0,1fr) 34px', gap: 10, alignItems: 'center' }}>
                <span className="label">{m}</span>
                <DotBar value={pct / 100} color={pct < 50 ? 'var(--ember)' : 'var(--accent)'} height={10} label={`${m} recovery`} />
                <span style={{ fontSize: 11, textAlign: 'right' }}>{pct}</span>
              </div>
            );
          })}
        </div>
      </Glass>

      {game.sessions.length > 0 && (
        <Glass radius={26} padding="10px 16px">
          <span className="label label--strong">Recent sessions</span>
          {game.sessions.slice(0, 4).map((s, i) => (
            <div key={i} className="list-row">
              <span className="label" style={{ width: 54 }}>
                {new Date(s.day).toLocaleDateString('en', { weekday: 'short', day: 'numeric' })}
              </span>
              <span style={{ flex: 1 }}>{WORKOUTS[s.id].name}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                {s.minutes} min · +{s.xp} XP
              </span>
            </div>
          ))}
        </Glass>
      )}
    </div>
  );
}

/* ---------------- Workout session (full screen) ---------------- */

function WeightField({ exercise, value, onChange }: { exercise: string; value: number; onChange: (v: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const step = weightStep(exercise);
  const bump = (d: number) => onChange(Math.max(0, Math.round((value + d) * 10) / 10));
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button type="button" aria-label={`Decrease ${exercise} weight`} className="icon-btn glass" style={{ width: 44, height: 44, borderRadius: 14, fontSize: 20 }} onClick={() => bump(-step)}>
        −
      </button>
      <label style={{ flex: 1, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
        <span className="sr-only">{exercise} weight in kg</span>
        {isBodyweight(exercise) && <span style={{ fontSize: 16 }}>BW +</span>}
        <input
          inputMode="decimal"
          value={text}
          onChange={(e) => {
            const t = e.target.value.replace(/[^\d.]/g, '');
            setText(t);
            if (t !== '' && !t.endsWith('.') && !Number.isNaN(Number(t))) onChange(Number(t));
          }}
          onBlur={() => setText(String(value))}
          className="heavy"
          style={{ width: `${Math.max(2, text.length) + 0.5}ch`, textAlign: 'right', border: 0, background: 'transparent', color: 'var(--text)', fontSize: 24, padding: 0 }}
        />
        <span style={{ fontSize: 15 }}>kg</span>
      </label>
      <button type="button" aria-label={`Increase ${exercise} weight`} className="icon-btn glass" style={{ width: 44, height: 44, borderRadius: 14, fontSize: 20 }} onClick={() => bump(step)}>
        +
      </button>
    </div>
  );
}

export function Session() {
  const game = useGame();
  const { open } = useUi();
  const navigate = useNavigate();
  const now = useTick(1000);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const a = game.active;

  useEffect(() => {
    if (!a) navigate('/body', { replace: true });
  }, [a, navigate]);
  if (!a) return null;

  const w = WORKOUTS[a.id];
  const total = a.sets.reduce((n, s) => n + s.length, 0);
  const done = a.sets.reduce((n, s) => n + s.filter(Boolean).length, 0);

  const setWeight = (i: number, v: number) => game.updateSession((s) => ({ ...s, w: s.w.map((x, j) => (j === i ? v : x)) }));
  const toggleSet = (i: number, j: number) =>
    game.updateSession((s) => ({ ...s, sets: s.sets.map((row, r) => (r === i ? row.map((v, c) => (c === j ? !v : v)) : row)) }));

  const finish = () => {
    game.finishSession();
    navigate('/body', { replace: true });
    open({ kind: 'session' });
  };

  return (
    <div className="session">
      <header className="session__head">
        <div className="row">
          <button type="button" className="btn btn--ghost glass" style={{ height: 36, padding: '0 16px', fontSize: 14 }} onClick={() => navigate('/body')}>
            Close
          </button>
          <span className="pill glass" role="timer" aria-label="Workout time" style={{ fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>
            {clockOf(now - a.startedAt)}
          </span>
        </div>
        <h1 className="big" style={{ fontSize: 52, margin: 0 }}>
          {w.name}
        </h1>
        <div style={{ display: 'grid', gap: 8 }}>
          <DotBar value={total ? done / total : 0} color="var(--accent)" label="Sets done" />
          <div className="row">
            <span className="label">
              {done} / {total} sets
            </span>
            <div style={{ width: 170 }}>
              <Segmented<string>
                label="Sets per exercise"
                value={String(game.setsPerExercise)}
                onChange={(v) => game.setSetsPerExercise(Number(v))}
                options={[3, 4, 5].map((n) => ({ value: String(n), label: `${n} sets` }))}
              />
            </div>
          </div>
        </div>
      </header>

      <div className="session__body">
        <div style={{ border: '1px dashed var(--line)', borderRadius: 22, padding: 16, display: 'grid', gap: 8 }}>
          <span className="label">Warm-up</span>
          <span>{w.warm}</span>
          <button
            type="button"
            aria-pressed={a.warm}
            className={a.warm ? 'pill pill--solid' : 'pill glass'}
            style={{ justifySelf: 'start', height: 32 }}
            onClick={() => game.updateSession((s) => ({ ...s, warm: !s.warm }))}
          >
            {a.warm ? (
              <>
                <CheckIcon /> Warm-up done
              </>
            ) : (
              'Mark warm-up done'
            )}
          </button>
        </div>

        {w.ex.map((e, i) => {
          const last = game.lastWeight(e);
          const diff = last === null ? 0 : Math.round((a.w[i] - last) * 10) / 10;
          const complete = a.sets[i].every(Boolean);
          return (
            <Glass key={e} radius={22} style={{ display: 'grid', gap: 12, opacity: complete ? 0.7 : 1 }}>
              <div className="row row--baseline">
                <span style={{ fontWeight: 600, fontSize: 16 }}>{e}</span>
                <span className="label" style={{ whiteSpace: 'nowrap' }}>
                  {a.sets[i].length} × 10 reps
                </span>
              </div>
              <WeightField exercise={e} value={a.w[i]} onChange={(v) => setWeight(i, v)} />
              <span
                style={{
                  fontSize: 12,
                  textAlign: 'center',
                  marginTop: -6,
                  color: last === null ? 'var(--muted)' : diff > 0 ? 'var(--accent)' : diff < 0 ? 'var(--ember)' : 'var(--muted)',
                }}
              >
                {last === null
                  ? 'First log · suggested start'
                  : `Last ${fmtWeight(e, last)}${diff > 0 ? ` · ▲ +${diff} kg` : diff < 0 ? ` · ▼ ${diff} kg` : ' · same'}`}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                {a.sets[i].map((v, j) => (
                  <button
                    key={j}
                    type="button"
                    aria-pressed={v}
                    aria-label={`${e} set ${j + 1}`}
                    onClick={() => toggleSet(i, j)}
                    className={v ? undefined : 'glass'}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      height: 44,
                      borderRadius: 14,
                      fontSize: 12,
                      fontWeight: 600,
                      ...(v ? { background: 'var(--solid)', color: 'var(--on-solid)', border: 0 } : { color: 'var(--muted)' }),
                    }}
                  >
                    {v ? '✓' : `Set ${j + 1}`}
                  </button>
                ))}
              </div>
            </Glass>
          );
        })}
      </div>

      <footer className="session__foot">
        <button type="button" className="btn btn--primary btn--block" disabled={done === 0} onClick={finish}>
          {done === 0 ? 'Tick a set to finish' : `Finish workout · ${done}/${total} sets`}
        </button>
        <button
          type="button"
          className="label"
          style={{ background: 'none', border: 0, padding: 8, color: confirmDiscard ? 'var(--ember)' : 'var(--muted)' }}
          onClick={() => {
            if (!confirmDiscard) return setConfirmDiscard(true);
            game.discardSession();
          }}
        >
          {confirmDiscard ? 'Tap again to discard this workout' : 'Discard workout'}
        </button>
      </footer>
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
