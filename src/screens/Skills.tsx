import { Fragment, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Carousel } from '../components/Carousel';
import { DotBar, Glass, Hero, LevelPill } from '../components/primitives';
import { TopBar } from '../components/Shell';
import { useGame } from '../state/game';
import { BODY_RANK_XP, BODY_SKILLS, BODY_TIERS, rankOf } from '../lib/bodySkills';
import { levelOf, SKILL_TREES, TREE_ORDER, TREES, xpIntoLevel, XP_PER_LEVEL, type Skill, type Tree } from '../lib/skills';

function SkillNode({ skill, rank, unlocked, selected, onSelect }: { skill: Skill; rank: number; unlocked: boolean; selected: boolean; onSelect: () => void }) {
  return (
    <div style={{ display: 'grid', justifyItems: 'center', gap: 5, width: 80, textAlign: 'center', opacity: unlocked ? 1 : 0.4 }}>
      <button
        type="button"
        aria-label={`${skill.name}, rank ${rank} of ${skill.maxRank}${unlocked ? '' : ', locked'}`}
        aria-pressed={selected}
        disabled={!unlocked}
        onClick={onSelect}
        className={selected ? undefined : 'glass'}
        style={{
          width: 54,
          height: 54,
          borderRadius: '50%',
          display: 'grid',
          placeItems: 'center',
          fontFamily: 'var(--font-display)',
          fontWeight: 900,
          fontSize: 15,
          color: selected ? 'var(--on-solid)' : 'var(--text)',
          ...(selected ? { background: 'var(--solid)', border: 0, boxShadow: '0 0 calc(28px * var(--glow)) rgba(169,139,255,.6)' } : {}),
        }}
      >
        {skill.abbr}
      </button>
      <span className="muted" style={{ fontSize: 11, lineHeight: 1.2 }}>
        {skill.name}
        <br />
        {rank}/{skill.maxRank}
      </span>
    </div>
  );
}

const Connector = () => (
  <div
    aria-hidden="true"
    style={{ width: 1, height: 16, margin: '0 auto', backgroundImage: 'linear-gradient(var(--track-dot) 50%, transparent 50%)', backgroundSize: '1px 4px' }}
  />
);

/** Body skills rank up on their own from logged lifts, weigh-ins and protein days. */
function BodyTreeView() {
  const { bodyStats } = useGame();
  const [selected, setSelected] = useState(BODY_TIERS[0][0].id);
  const tiers = [...BODY_TIERS].reverse();
  const sel = BODY_SKILLS.find((s) => s.id === selected)!;
  const rank = rankOf(sel, bodyStats);
  const value = sel.value(bodyStats);
  const next = sel.thresholds[rank];

  return (
    <div style={{ display: 'grid', justifyItems: 'center' }}>
      {tiers.map((tier, i) => (
        <Fragment key={i}>
          <div style={{ display: 'flex', gap: 18 }}>
            {tier.map((s) => (
              <SkillNode
                key={s.id}
                skill={{ id: s.id, abbr: s.abbr, name: s.name, maxRank: s.thresholds.length }}
                rank={rankOf(s, bodyStats)}
                unlocked
                selected={selected === s.id}
                onSelect={() => setSelected(s.id)}
              />
            ))}
          </div>
          {i < tiers.length - 1 && (
            <>
              <div style={{ height: 6 }} />
              <Connector />
            </>
          )}
        </Fragment>
      ))}
      <div style={{ width: '100%', marginTop: 16, display: 'grid', gap: 8 }}>
        <div className="row row--baseline">
          <span style={{ fontWeight: 600 }}>{sel.name}</span>
          <span className="label">
            Rank {rank} / {sel.thresholds.length} · +{BODY_RANK_XP} XP per rank
          </span>
        </div>
        <span className="muted" style={{ fontSize: 13 }}>
          {sel.how}
        </span>
        {next !== undefined ? (
          <>
            <DotBar value={value / next} color="var(--tree-body)" label={`${sel.name} progress`} />
            <span className="label">
              {sel.unit(value)} · next rank at {sel.unit(next)}
            </span>
          </>
        ) : (
          <span className="label" style={{ color: 'var(--accent)' }}>
            Maxed · {sel.unit(value)}
          </span>
        )}
      </div>
    </div>
  );
}

function TreeView({ tree }: { tree: Tree }) {
  const game = useGame();
  const level = levelOf(game.xp[tree]);
  const tiers = [...SKILL_TREES[tree]].reverse();
  const firstOpen = SKILL_TREES[tree][0]?.skills[0]?.id ?? null;
  const [selected, setSelected] = useState<string | null>(firstOpen);
  useEffect(() => setSelected(firstOpen), [firstOpen]);

  if (!tiers.length) {
    return (
      <p className="muted" style={{ margin: 0, textAlign: 'center' }}>
        {TREES[tree].name} skills are on the way.
      </p>
    );
  }

  const sel = tiers.flatMap((t) => t.skills).find((s) => s.id === selected);
  const selRank = sel ? game.skills[sel.id] ?? 0 : 0;

  return (
    <div style={{ display: 'grid', justifyItems: 'center' }}>
      {tiers.map((tier, i) => {
        const unlocked = level >= tier.unlockLevel;
        return (
          <Fragment key={tier.unlockLevel}>
            <div style={{ display: 'flex', gap: 18 }}>
              {tier.skills.map((s) => (
                <SkillNode key={s.id} skill={s} rank={game.skills[s.id] ?? 0} unlocked={unlocked} selected={selected === s.id} onSelect={() => setSelected(s.id)} />
              ))}
            </div>
            {!unlocked ? (
              <span className="label" style={{ color: 'var(--ember)', margin: '6px 0' }}>
                Unlocks at Lv {tier.unlockLevel}
              </span>
            ) : (
              i < tiers.length - 1 && <div style={{ height: 6 }} />
            )}
            {i < tiers.length - 1 && <Connector />}
          </Fragment>
        );
      })}
      {sel && (
        <button
          type="button"
          className="btn btn--primary btn--block"
          style={{ marginTop: 16 }}
          disabled={game.perkPoints < 1 || selRank >= sel.maxRank}
          onClick={() => game.spendPerk(sel.id)}
        >
          {selRank >= sel.maxRank ? `${sel.name} maxed` : `Spend perk point on ${sel.name}`}
        </button>
      )}
    </div>
  );
}

export default function Skills() {
  const game = useGame();
  const [params] = useSearchParams();
  const initial = TREE_ORDER.indexOf((params.get('tree') as Tree) ?? 'mind');
  const [index, setIndex] = useState(Math.max(0, initial));
  const tree = TREE_ORDER[index];

  return (
    <div className="screen">
      <TopBar right={<LevelPill level={game.overallLevel} />} />
      <Carousel label="Skill trees" onIndexChange={setIndex}>
        {TREE_ORDER.map((t) => {
          const xp = xpIntoLevel(game.xp[t]);
          const lv = levelOf(game.xp[t]);
          return (
            <Hero key={t} tone={TREES[t].tone} style={{ flexBasis: 290 }}>
              <div className="row">
                <span className="label label--strong">{TREES[t].name} tree</span>
                <span className="label label--strong">{t === 'body' ? 'earned from stats' : `${game.perkPoints} pts`}</span>
              </div>
              <div style={{ display: 'grid', justifyItems: 'center', gap: 4, padding: '4px 0' }}>
                <div className="big" style={{ fontSize: 46 }}>
                  LV {lv}
                </div>
                <span className="muted" style={{ fontSize: 13 }}>
                  {xp} / {XP_PER_LEVEL} XP to Lv {lv + 1}
                </span>
              </div>
              <DotBar value={xp / XP_PER_LEVEL} label={`${TREES[t].name} XP`} />
            </Hero>
          );
        })}
      </Carousel>
      <Glass radius={28}>
        {tree === 'body' ? <BodyTreeView /> : <TreeView tree={tree} />}
      </Glass>
    </div>
  );
}
