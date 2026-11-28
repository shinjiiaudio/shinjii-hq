import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { DotBar, Glass, Hero, Segmented, XpBar } from '../components/primitives';
import { Sheet, SheetHeader } from '../components/Sheet';
import { Avatar, SettingsButton, TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { ACTIVITY, computeTargets, fmt, type Activity, type FuelGoal, type Sex } from '../lib/fuel';
import { downloadBackup, describeBackup, readBackup, resetEverything, restoreBackup } from '../lib/backup';
import { goalProgress, totalSets } from '../lib/bodySkills';
import { TREES, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { fmtWeight, isBodyweight } from '../lib/workouts';

/** Shrinks a photo to a small square JPEG data URL so it fits in local storage. */
function toAvatar(file: File, size = 192): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      const s = Math.min(img.width, img.height);
      c.getContext('2d')!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(img.src);
      resolve(c.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => reject(new Error('Couldn’t read that image.'));
    img.src = URL.createObjectURL(file);
  });
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <Glass radius={20} padding={12}>
      <div style={{ display: 'grid', gap: 4 }}>
        <span className="label">{label}</span>
        <div className="big" style={{ fontSize: 24 }}>
          {value}
        </div>
        {sub && <span className="label label--faint">{sub}</span>}
      </div>
    </Glass>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ display: 'grid', gap: 4, minWidth: 0 }}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

const small = { height: 42, padding: '0 14px', fontSize: 15, borderRadius: 14 } as const;

function WeightSparkline({ points, goal }: { points: number[]; goal: number }) {
  if (points.length < 2) return null;
  const all = [...points, goal];
  const lo = Math.min(...all) - 0.5;
  const hi = Math.max(...all) + 0.5;
  const y = (v: number) => 36 - ((v - lo) / (hi - lo)) * 32;
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${(i / (points.length - 1)) * 100},${y(v)}`).join(' ');
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" style={{ width: '100%', height: 60 }} role="img" aria-label={`Weigh-ins from ${points[0]} to ${points.at(-1)} kg`}>
      <line x1="0" x2="100" y1={y(goal)} y2={y(goal)} stroke="var(--faint)" strokeDasharray="2 2" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

export default function Profile() {
  const game = useGame();
  const navigate = useNavigate();
  const photoInput = useRef<HTMLInputElement>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  const [body, setBody] = useState({
    heightCm: String(game.fuelGoal.heightCm),
    age: String(game.fuelGoal.age),
    sex: game.fuelGoal.sex,
    activity: game.fuelGoal.activity,
    nowKg: String(game.fuelGoal.nowKg),
    goalKg: String(game.fuelGoal.goalKg),
  });
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Awaited<ReturnType<typeof readBackup>> | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const num = (s: string, fallback: number) => (Number.isFinite(Number(s)) && Number(s) > 0 ? Number(s) : fallback);
  const draftGoal: FuelGoal = {
    ...game.fuelGoal,
    heightCm: num(body.heightCm, game.fuelGoal.heightCm),
    age: num(body.age, game.fuelGoal.age),
    sex: body.sex,
    activity: body.activity,
    nowKg: num(body.nowKg, game.fuelGoal.nowKg),
    goalKg: num(body.goalKg, game.fuelGoal.goalKg),
  };
  const draftTargets = computeTargets(draftGoal);
  const edit = (patch: Partial<typeof body>) => {
    setBody((b) => ({ ...b, ...patch }));
    setSaved(false);
  };

  const onPhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      game.setProfile({ photo: await toAvatar(f) });
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const onBackupFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      setError(null);
      setPending(await readBackup(f));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  // ---- Stats from logged data ----
  const now = new Date();
  const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  const sessionsThisMonth = game.sessions.filter((s) => s.day.startsWith(monthPrefix)).length;
  const volume = Object.values(game.liftLogs)
    .flat()
    .reduce((n, l) => n + l.w * l.sets * 10, 0);
  const tasksDone = game.items.filter((i) => i.kind === 'tasks' && i.done).length;
  const ideas = game.items.filter((i) => i.kind === 'ideas').length;
  const worriesGone = game.items.filter((i) => i.kind === 'worries' && i.done).length;
  const records = Object.entries(game.liftLogs)
    .filter(([e, l]) => l.length && !isBodyweight(e))
    .map(([e, l]) => ({ e, best: Math.max(...l.map((x) => x.w)), last: l.at(-1)!.w }))
    .sort((a, b) => b.best - a.best)
    .slice(0, 6);
  const weights = game.weighIns.map((w) => w.kg);
  const progress = goalProgress(game.bodyStats);
  const totalXp = game.xp.body + game.xp.mind + game.xp.grit;

  return (
    <div className="screen">
      <TopBar
        left={
          <button type="button" className="pill glass" onClick={() => navigate(-1)}>
            ← Back
          </button>
        }
        right={<SettingsButton />}
      />

      <Glass radius={28} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <button type="button" aria-label="Change profile photo" onClick={() => photoInput.current?.click()} style={{ padding: 0, border: 0, background: 'none', borderRadius: '50%', position: 'relative' }}>
          <Avatar size={76} />
          <span className="pill pill--solid pill--xs" style={{ position: 'absolute', right: -6, bottom: -4, height: 22, padding: '0 8px' }}>
            Edit
          </span>
        </button>
        <input ref={photoInput} type="file" accept="image/*" hidden onChange={onPhoto} />
        <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 4 }}>
          <label>
            <span className="sr-only">Your name</span>
            <input
              value={game.profile.name}
              placeholder="Your name"
              onChange={(e) => game.setProfile({ name: e.target.value.slice(0, 40) })}
              className="big"
              style={{ width: '100%', fontSize: 26, border: 0, padding: 0, background: 'transparent', color: 'var(--text)' }}
            />
          </label>
          <span className="label">
            LV {game.overallLevel} · {fmt(totalXp)} XP · {game.streak}-day streak
          </span>
        </div>
        {game.profile.photo && (
          <button type="button" className="label" style={{ background: 'none', border: 0, alignSelf: 'flex-start' }} onClick={() => game.setProfile({ photo: null })}>
            Remove photo
          </button>
        )}
      </Glass>

      <Glass radius={26}>
        <div className="stack">
          {(['body', 'mind', 'grit'] as const).map((t) => (
            <XpBar key={t} name={`${TREES[t].name} · LV ${Math.floor(game.xp[t] / XP_PER_LEVEL) + 1}`} color={TREES[t].color} current={xpIntoLevel(game.xp[t])} max={XP_PER_LEVEL} />
          ))}
        </div>
      </Glass>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <Stat label="Workouts" value={game.sessions.length} sub={`${sessionsThisMonth} this month`} />
        <Stat label="Sets logged" value={fmt(totalSets(game.liftLogs))} sub={`${fmt(Math.round(volume))} kg moved`} />
        <Stat label="Best streak" value={`${Math.max(game.bestStreak, game.streak)}d`} sub={`Now ${game.streak} days`} />
        <Stat label="Tasks done" value={tasksDone} sub={`${game.openTasks} still open`} />
        <Stat label="Ideas" value={ideas} sub={`${worriesGone} worries let go`} />
        <Stat label="Protein days" value={game.proteinDays.length} sub={`Target ${game.targets.protein} g`} />
      </div>

      <Hero tone="ember" radius={28} padding={16}>
        <div className="row">
          <span className="label label--strong">Weight</span>
          <span className="label label--strong">{Math.round(progress * 100)}% to goal</span>
        </div>
        <div className="row row--baseline" style={{ justifyContent: 'flex-start', gap: 8 }}>
          <div className="big" style={{ fontSize: 40 }}>
            {game.fuelGoal.nowKg}
          </div>
          <span className="muted">
            kg · started {game.startKg} · goal {game.fuelGoal.goalKg}
          </span>
        </div>
        <WeightSparkline points={weights} goal={game.fuelGoal.goalKg} />
        <DotBar value={progress} label="Progress to goal weight" />
      </Hero>

      <Glass radius={26}>
        <form
          className="stack"
          style={{ gap: 12 }}
          onSubmit={(e) => {
            e.preventDefault();
            game.setFuelGoal(draftGoal);
            setSaved(true);
          }}
        >
          <span className="label label--strong">Body details · used for your Fuel targets</span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <Field label="Weight now (kg)">
              <input className="field" style={small} inputMode="decimal" value={body.nowKg} onChange={(e) => edit({ nowKg: e.target.value.replace(/[^\d.]/g, '') })} />
            </Field>
            <Field label="Goal weight (kg)">
              <input className="field" style={small} inputMode="decimal" value={body.goalKg} onChange={(e) => edit({ goalKg: e.target.value.replace(/[^\d.]/g, '') })} />
            </Field>
            <Field label="Height (cm)">
              <input className="field" style={small} inputMode="numeric" value={body.heightCm} onChange={(e) => edit({ heightCm: e.target.value.replace(/\D/g, '') })} />
            </Field>
            <Field label="Age">
              <input className="field" style={small} inputMode="numeric" value={body.age} onChange={(e) => edit({ age: e.target.value.replace(/\D/g, '') })} />
            </Field>
          </div>
          <Field label="Activity">
            <select className="field" style={{ ...small, appearance: 'none' }} value={body.activity} onChange={(e) => edit({ activity: e.target.value as Activity })}>
              {(Object.keys(ACTIVITY) as Activity[]).map((k) => (
                <option key={k} value={k} style={{ color: '#0b0b12' }}>
                  {ACTIVITY[k].label}
                </option>
              ))}
            </select>
          </Field>
          <div style={{ display: 'grid', gap: 4 }}>
            <span className="label">Sex (for the calorie formula)</span>
            <Segmented<Sex>
              label="Sex"
              value={body.sex}
              onChange={(sex) => edit({ sex })}
              options={[
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
              ]}
            />
          </div>
          <span className="muted" style={{ fontSize: 13 }}>
            Daily target: {fmt(draftTargets.kcal)} kcal · {draftTargets.protein} g protein
          </span>
          <button type="submit" className="btn btn--primary btn--block">
            {saved ? 'Saved ✓' : 'Save details'}
          </button>
        </form>
      </Glass>

      {records.length > 0 && (
        <Glass radius={26} padding="10px 16px">
          <span className="label label--strong">Personal bests</span>
          {records.map((r) => (
            <div key={r.e} className="list-row">
              <span style={{ flex: 1, minWidth: 0 }}>{r.e}</span>
              <span className="muted" style={{ fontSize: 12 }}>
                last {fmtWeight(r.e, r.last)}
              </span>
              <span style={{ fontWeight: 600, minWidth: 60, textAlign: 'right' }}>{fmtWeight(r.e, r.best)}</span>
            </div>
          ))}
        </Glass>
      )}

      <Glass radius={26}>
        <div className="stack" style={{ gap: 12 }}>
          <span className="label label--strong">Your data</span>
          <span className="muted" style={{ fontSize: 13 }}>
            Everything is saved on this device only. Download a backup to keep it safe or move it to another device.
          </span>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="btn btn--primary" style={{ flex: 1 }} onClick={downloadBackup}>
              Download backup
            </button>
            <button type="button" className="btn btn--ghost glass" style={{ flex: 1 }} onClick={() => backupInput.current?.click()}>
              Import backup
            </button>
            <input ref={backupInput} type="file" accept="application/json,.json" hidden onChange={onBackupFile} />
          </div>
          {error && (
            <span role="alert" style={{ color: 'var(--ember)', fontSize: 13 }}>
              {error}
            </span>
          )}
          <button type="button" className="btn btn--danger btn--block" onClick={() => setConfirmReset(true)}>
            Reset everything
          </button>
        </div>
      </Glass>

      {pending && (
        <Sheet label="Import backup" onClose={() => setPending(null)}>
          <SheetHeader title="Import backup?" onClose={() => setPending(null)} />
          <p style={{ margin: 0 }}>
            This replaces everything on this device with the backup from <strong>{describeBackup(pending)}</strong>. Anything you’ve logged since then on this device will be lost.
          </p>
          <button type="button" className="btn btn--primary btn--block" onClick={() => restoreBackup(pending)}>
            Replace with backup
          </button>
          <button type="button" className="btn btn--ghost glass btn--block" onClick={() => setPending(null)}>
            Cancel
          </button>
        </Sheet>
      )}

      {confirmReset && (
        <Sheet label="Reset everything" onClose={() => setConfirmReset(false)}>
          <SheetHeader title="Are you sure?" onClose={() => setConfirmReset(false)} />
          <p style={{ margin: 0 }}>
            This permanently deletes all your XP, levels, skills, workouts, lift history, weigh-ins, food logs, tasks, ideas, notes, worries, calendar plans, profile and appearance settings from this device.
          </p>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>
            It can’t be undone. Download a backup first if you might want any of it back.
          </p>
          <button type="button" className="btn btn--ghost glass btn--block" onClick={downloadBackup}>
            Download backup first
          </button>
          <button type="button" className="btn btn--danger btn--block" onClick={resetEverything}>
            Yes, reset everything
          </button>
          <button type="button" className="btn btn--primary btn--block" onClick={() => setConfirmReset(false)}>
            Cancel
          </button>
        </Sheet>
      )}
    </div>
  );
}
