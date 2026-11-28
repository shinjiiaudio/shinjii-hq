import { useNavigate } from 'react-router-dom';
import { DotBar, Hero } from '../components/primitives';
import { Sheet } from '../components/Sheet';
import { useGame } from '../state/game';
import { levelOf, TREES, unlockableAt, xpIntoLevel, XP_PER_LEVEL, type Tree } from '../lib/skills';

export function LevelUpSheet({ tree, onClose }: { tree: Tree; onClose: () => void }) {
  const game = useGame();
  const navigate = useNavigate();
  const level = levelOf(game.xp[tree]);
  const unlockable = unlockableAt(tree, level);

  return (
    <Sheet label="Level up" onClose={onClose}>
      <Hero tone={tree === 'grit' ? 'ember' : TREES[tree].tone} radius={30}>
        <div className="row">
          <span className="label label--strong">Level up</span>
          <span className="label label--strong">{TREES[tree].name}</span>
        </div>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '8px 0' }}>
          <div className="big" style={{ fontSize: 64 }}>
            LV {level}
          </div>
          <span className="muted">+1 perk point earned</span>
        </div>
        <DotBar value={xpIntoLevel(game.xp[tree]) / XP_PER_LEVEL} label={`${TREES[tree].name} XP`} />
      </Hero>
      <div className="row">
        <span style={{ fontSize: 15 }}>Unlockable now</span>
        <span className="label">
          {tree === 'body' ? 'Body skills rank up from your stats' : unlockable.length ? unlockable.map((s) => s.name).join(' · ') : 'Rank up an existing skill'}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          className="btn btn--primary btn--block"
          onClick={() => {
            onClose();
            navigate(`/skills?tree=${tree}`);
          }}
        >
          Spend perk point
        </button>
        <button type="button" className="btn btn--ghost glass" onClick={onClose}>
          Later
        </button>
      </div>
    </Sheet>
  );
}
