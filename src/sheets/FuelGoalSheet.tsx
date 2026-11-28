import { useState, type ReactNode } from 'react';
import { Hero, Segmented } from '../components/primitives';
import { Sheet, SheetHeader } from '../components/Sheet';
import { useGame } from '../state/game';
import { ACTIVITY, computeTargets, describeEta, fmt, type Activity, type FuelGoal, type Pace } from '../lib/fuel';

function KgField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label style={{ flex: 1, display: 'grid', gap: 6 }}>
      <span className="label">{label}</span>
      <span style={{ display: 'flex', alignItems: 'center', gap: 6, height: 58, padding: '0 16px', borderRadius: 20, border: '1px solid var(--line)', background: 'var(--field-bg)' }}>
        <input
          type="text"
          inputMode="decimal"
          value={value}
          aria-label={`${label} in kg`}
          onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))}
          className="heavy"
          style={{ width: 70, border: 0, background: 'transparent', color: 'var(--text)', fontSize: 30, padding: 0 }}
        />
        <span className="muted" style={{ fontSize: 13 }}>
          kg
        </span>
      </span>
    </label>
  );
}

function StatField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label style={{ flex: 1, minWidth: 0, display: 'grid', gap: 2, padding: '10px 12px', borderRadius: 16, border: '1px solid var(--line)' }}>
      <span className="label">{label}</span>
      {children}
    </label>
  );
}

const inlineInput = { width: '100%', border: 0, padding: 0, background: 'transparent', color: 'var(--text)', fontSize: 14 } as const;

export function FuelGoalSheet({ onClose }: { onClose: () => void }) {
  const game = useGame();
  const [g, setG] = useState<FuelGoal>(game.fuelGoal);
  const [nowText, setNowText] = useState(String(g.nowKg));
  const [goalText, setGoalText] = useState(String(g.goalKg));

  const draft: FuelGoal = { ...g, nowKg: Number(nowText) || g.nowKg, goalKg: Number(goalText) || g.goalKg };
  const t = computeTargets(draft);
  const gaining = draft.goalKg >= draft.nowKg;

  const save = () => {
    game.setFuelGoal(draft);
    onClose();
  };

  return (
    <Sheet label="Weight goal" onClose={onClose}>
      <SheetHeader title="Your goal" onClose={onClose} />

      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
        <KgField label="Now" value={nowText} onChange={setNowText} />
        <span className="muted" aria-hidden="true" style={{ paddingBottom: 18 }}>
          →
        </span>
        <KgField label="Goal" value={goalText} onChange={setGoalText} />
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <span className="label label--strong">Pace</span>
        <Segmented<Pace>
          label="Pace"
          value={g.pace}
          onChange={(pace) => setG({ ...g, pace })}
          options={[
            { value: 'slow', label: 'Slow · 0.25' },
            { value: 'lean', label: 'Lean · 0.35' },
            { value: 'fast', label: 'Fast · 0.5' },
          ]}
        />
        <span className="muted" style={{ fontSize: 12, textAlign: 'center' }}>
          kg per week · {gaining ? 'lean keeps fat gain low' : 'lean keeps muscle loss low'}
        </span>
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <StatField label="Height">
          <span style={{ display: 'flex', gap: 4, fontSize: 14 }}>
            <input style={{ ...inlineInput, width: 36 }} inputMode="numeric" value={g.heightCm} onChange={(e) => setG({ ...g, heightCm: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
            cm
          </span>
        </StatField>
        <StatField label="Age">
          <input style={inlineInput} inputMode="numeric" value={g.age} onChange={(e) => setG({ ...g, age: Number(e.target.value.replace(/\D/g, '')) || 0 })} />
        </StatField>
        <StatField label="Activity">
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14 }}>
            <select
              value={g.activity}
              onChange={(e) => setG({ ...g, activity: e.target.value as Activity })}
              style={{ ...inlineInput, width: 'auto', minWidth: 0, flex: 1, appearance: 'none', cursor: 'pointer' }}
            >
              {(Object.keys(ACTIVITY) as Activity[]).map((k) => (
                <option key={k} value={k} style={{ color: '#0b0b12' }}>
                  {ACTIVITY[k].label}
                </option>
              ))}
            </select>
            <span aria-hidden="true">▾</span>
          </span>
        </StatField>
      </div>

      <Hero tone="ember" radius={28} padding={16}>
        <div className="row">
          <span className="label label--strong">Your daily target</span>
          <span className="label label--strong">Auto</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <div className="big" style={{ fontSize: 44 }}>
            {fmt(t.kcal)}
          </div>
          <span className="muted">kcal</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0,1fr))', gap: 8 }}>
          {[
            ['Protein', t.protein, 'var(--lime)'],
            ['Carbs', t.carbs, 'var(--sky)'],
            ['Fat', t.fat, 'var(--violet)'],
          ].map(([name, v, c]) => (
            <div key={name} style={{ display: 'grid', gap: 2 }}>
              <span className="label" style={{ color: String(c) }}>
                {name}
              </span>
              <span className="heavy" style={{ fontSize: 20 }}>
                {v}g
              </span>
            </div>
          ))}
        </div>
        <span style={{ fontSize: 13 }}>
          {t.eta ? `Reach ${draft.goalKg} kg around ${describeEta(t.eta)} · ~${t.weeks} weeks` : "You're at your goal weight · maintenance calories"}
        </span>
      </Hero>

      <button type="button" className="btn btn--primary btn--block" onClick={save}>
        Save targets
      </button>
      <span className="faint" style={{ fontSize: 11, textAlign: 'center', lineHeight: 1.5 }}>
        Estimate from the Mifflin-St Jeor formula plus a {gaining ? 'surplus' : 'deficit'} for your pace. Log a weekly weigh-in and it re-tunes your targets.
      </span>
    </Sheet>
  );
}
