import { CheckIcon, CloseIcon } from './Icons';
import { useGame, type Item, type Kind } from '../state/game';
import { EFFORT_LABEL } from '../lib/priority';

const KIND_LABEL: Record<Kind, string> = { tasks: 'Task', ideas: 'Idea', notes: 'Note', worries: 'Worry' };
const DONE_LABEL: Record<Kind, string> = { tasks: 'done', ideas: 'used', notes: 'archived', worries: 'let go' };

/** A brain-dump item: check it off, re-file it, set effort (tasks), delete it. */
export function ItemRow({ item, showKind = true, badge }: { item: Item; showKind?: boolean; badge?: string }) {
  const game = useGame();
  return (
    <li className="list-row" style={{ alignItems: 'flex-start' }}>
      <button
        type="button"
        role="checkbox"
        aria-checked={item.done}
        aria-label={`Mark "${item.text}" ${DONE_LABEL[item.kind]}`}
        onClick={() => game.toggleItem(item.id)}
        className={item.done ? 'icon-btn icon-btn--sm icon-btn--solid' : 'icon-btn icon-btn--sm glass'}
        style={{ width: 30, height: 30 }}
      >
        {item.done && <CheckIcon />}
      </button>
      <div style={{ flex: 1, minWidth: 0, display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 15, textDecoration: item.done ? 'line-through' : 'none', color: item.done ? 'var(--muted)' : 'var(--text)', overflowWrap: 'anywhere' }}>
          {badge && (
            <span className="label" style={{ color: 'var(--accent)', marginRight: 6 }}>
              {badge}
            </span>
          )}
          {item.text}
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {item.kind === 'tasks' && (
            <button type="button" className={`effort effort--${item.effort}`} aria-label={`Effort: ${EFFORT_LABEL[item.effort]}. Tap to change`} onClick={() => game.cycleEffort(item.id)}>
              {EFFORT_LABEL[item.effort]}
            </button>
          )}
          {showKind && (
            <label>
              <span className="sr-only">Move to</span>
              <select className="item-kind" value={item.kind} onChange={(e) => game.setKind(item.id, e.target.value as Kind)}>
                {(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
                  <option key={k} value={k}>
                    {KIND_LABEL[k]} ▾
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>
      <button type="button" aria-label={`Delete "${item.text}"`} className="icon-btn icon-btn--sm" style={{ width: 30, height: 30, background: 'none', border: 0, color: 'var(--faint)' }} onClick={() => game.removeItem(item.id)}>
        <CloseIcon size={14} />
      </button>
    </li>
  );
}
