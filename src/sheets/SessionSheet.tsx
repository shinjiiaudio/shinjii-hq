import { DotBar, DotDome } from '../components/primitives';
import { Sheet } from '../components/Sheet';
import { useGame } from '../state/game';
import { useUi } from '../state/ui';
import { xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { sessionRewards, SPLITS, type SplitCode } from '../lib/training';

export function SessionSheet({ split, onClose }: { split: SplitCode; onClose: () => void }) {
  const game = useGame();
  const { open } = useUi();
  const s = SPLITS[split];
  const rewards = sessionRewards(split);
  const total = rewards.reduce((n, r) => n + r.xp, 0);
  const bodyGain = rewards.filter((r) => r.tree === 'body').reduce((n, r) => n + r.xp, 0);
  const after = xpIntoLevel(game.xp.body + bodyGain);

  const collect = () => {
    const leveled = game.collectSession(split);
    if (leveled.length) open({ kind: 'levelUp', tree: leveled[0] });
    else onClose();
  };

  return (
    <Sheet label="Session complete" onClose={onClose}>
      <h2 className="sheet__title" style={{ textAlign: 'center' }}>
        {s.name} complete
      </h2>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        <DotDome width={130} />
        <div style={{ marginTop: 6, display: 'grid', justifyItems: 'center', gap: 2 }}>
          <div className="big" style={{ fontSize: 50 }}>
            +{total}
          </div>
          <span className="muted">XP · {s.minutes} min</span>
        </div>
      </div>
      <div>
        {rewards.map((r, i) => (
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
      <div style={{ display: 'grid', gap: 6 }}>
        <div className="row row--baseline">
          <span className="label" style={{ color: 'var(--accent)' }}>
            {s.name}
          </span>
          <span style={{ fontSize: 11 }}>
            {after} / {XP_PER_LEVEL}
          </span>
        </div>
        <DotBar value={after / XP_PER_LEVEL} color="var(--accent)" label="Body XP after this session" />
      </div>
      <button type="button" className="btn btn--primary btn--block" onClick={collect}>
        Collect XP
      </button>
    </Sheet>
  );
}
