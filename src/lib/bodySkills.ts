/**
 * Body skills are earned, not bought: each rank unlocks automatically from
 * logged stats (lifts, weigh-ins, protein days).
 */
export interface LiftLog {
  day: string;
  w: number;
  sets: number;
}

export interface BodyStats {
  logs: Record<string, LiftLog[]>;
  weighIns: { day: string; kg: number }[];
  startKg: number;
  goalKg: number;
  proteinDays: string[];
}

export interface BodySkill {
  id: string;
  abbr: string;
  name: string;
  how: string;
  thresholds: number[];
  value: (s: BodyStats) => number;
  unit: (n: number) => string;
}

/** Number of times a logged weight beat the previous log for that lift. */
export const countBeats = (logs: BodyStats['logs']) =>
  Object.values(logs).reduce((n, l) => n + l.filter((x, i) => i > 0 && x.w > l[i - 1].w).length, 0);

/** Lifts whose last 4 logs never dropped. */
export const countHeld = (logs: BodyStats['logs']) =>
  Object.values(logs).filter((l) => l.length >= 4 && l.slice(-4).every((x, i, a) => i === 0 || x.w >= a[i - 1].w)).length;

export const totalSets = (logs: BodyStats['logs']) => Object.values(logs).reduce((n, l) => n + l.reduce((m, x) => m + x.sets, 0), 0);

/** 0..1 progress from start weight to goal, using the latest weigh-in. */
export function goalProgress(s: BodyStats): number {
  const now = s.weighIns.at(-1)?.kg ?? s.startKg;
  const span = s.goalKg - s.startKg;
  if (span === 0) return 1;
  return Math.max(0, Math.min(1, (now - s.startKg) / span));
}

/** Goal reached and held: weigh-ins in a row within 0.5 kg of goal. */
export function heldAtGoal(s: BodyStats): number {
  let n = 0;
  for (let i = s.weighIns.length - 1; i >= 0 && Math.abs(s.weighIns[i].kg - s.goalKg) <= 0.5; i--) n++;
  return n;
}

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Tiers, bottom first (rendered top-down from the last). */
export const BODY_TIERS: BodySkill[][] = [
  [
    {
      id: 'overload',
      abbr: 'OV',
      name: 'Overload',
      how: 'Log a heavier weight than last time on any lift.',
      thresholds: [1, 5, 15],
      value: (s) => countBeats(s.logs),
      unit: (n) => plural(n, 'heavier lift'),
    },
    {
      id: 'fuelled',
      abbr: 'FU',
      name: 'Fuelled',
      how: 'Hit your daily protein target.',
      thresholds: [3, 7, 14],
      value: (s) => s.proteinDays.length,
      unit: (n) => plural(n, 'protein day'),
    },
  ],
  [
    {
      id: 'holding',
      abbr: 'HS',
      name: 'Holding Strong',
      how: 'Keep or beat your weight on a lift 4 sessions in a row.',
      thresholds: [1, 3, 6],
      value: (s) => countHeld(s.logs),
      unit: (n) => plural(n, 'lift'),
    },
    {
      id: 'volume',
      abbr: 'VO',
      name: 'Volume',
      how: 'Total sets logged across all sessions.',
      thresholds: [100, 300, 600],
      value: (s) => totalSets(s.logs),
      unit: (n) => plural(n, 'set'),
    },
  ],
  [
    {
      id: 'goal-weight',
      abbr: 'GW',
      name: 'Goal Weight',
      how: 'Move from your start weight to your goal. Log weigh-ins in Fuel.',
      thresholds: [25, 50, 75, 100],
      value: (s) => Math.round(goalProgress(s) * 100),
      unit: (n) => `${n}% of the way`,
    },
    {
      id: 'maintain',
      abbr: 'MT',
      name: 'Maintain',
      how: 'Once at goal, stay within 0.5 kg of it across weigh-ins.',
      thresholds: [2, 4],
      value: heldAtGoal,
      unit: (n) => plural(n, 'weigh-in'),
    },
  ],
];

export const BODY_SKILLS = BODY_TIERS.flat();

export function rankOf(skill: BodySkill, stats: BodyStats): number {
  const v = skill.value(stats);
  return skill.thresholds.filter((t) => v >= t).length;
}

export const BODY_RANK_XP = 50;
