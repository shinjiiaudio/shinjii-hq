import { DotDome } from '../components/primitives';
import { Sheet } from '../components/Sheet';
import { useGame } from '../state/game';
import { fmtWeight } from '../lib/workouts';

export function SessionSheet({ onClose }: { onClose: () => void }) {
  const { lastSummary: s } = useGame();
  if (!s) return null;

  return (
    <Sheet label="Session complete" onClose={onClose}>
      <h2 className="sheet__title" style={{ textAlign: 'center' }}>
        {s.name} complete
      </h2>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <DotDome width={130} />
        <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 2 }}>
          <div className="big" style={{ fontSize: 50 }}>
            +{s.total}
          </div>
          <span className="muted">XP · {s.minutes} min</span>
        </div>
      </div>
      <div>
        {s.lines.map((r, i) => (
          <div key={r.label} className="row" style={{ padding: '9px 0', borderTop: i ? '1px solid var(--line)' : 0 }}>
            <span>
              {r.label}{' '}
              <span className="label" style={{ marginLeft: 4 }}>
                {r.tag}
              </span>
            </span>
            <span>+{r.xp}</span>
          </div>
        ))}
      </div>
      {s.lifts.length > 0 && (
        <div>
          <span className="label label--strong">Weights vs last time</span>
          {s.lifts.map((l) => {
            const d = Math.round((l.to - l.from) * 10) / 10;
            return (
              <div key={l.e} className="row" style={{ padding: '8px 0', borderTop: '1px solid var(--line)', fontSize: 14 }}>
                <span style={{ flex: 1, minWidth: 0 }}>{l.e}</span>
                <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                  {fmtWeight(l.e, l.from)} → {fmtWeight(l.e, l.to)}
                </span>
                <span style={{ minWidth: 52, textAlign: 'right', color: d > 0 ? 'var(--accent)' : d < 0 ? 'var(--ember)' : 'var(--muted)' }}>
                  {d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : '='}
                </span>
              </div>
            );
          })}
        </div>
      )}
      <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
        Collect XP
      </button>
    </Sheet>
  );
}
