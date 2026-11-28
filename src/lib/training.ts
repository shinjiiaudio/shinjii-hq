import { weekdayMon } from './time';

export type SplitCode = 'PU' | 'PL' | 'L1' | 'L2' | 'RS';

export const SPLITS: Record<SplitCode, { name: string; minutes: number; maxXp: number }> = {
  PU: { name: 'Push', minutes: 44, maxXp: 325 },
  PL: { name: 'Pull', minutes: 42, maxXp: 310 },
  L1: { name: 'Legs', minutes: 50, maxXp: 340 },
  L2: { name: 'Legs', minutes: 48, maxXp: 330 },
  RS: { name: 'Rest', minutes: 0, maxXp: 0 },
};

/** Weekly PPL plan, Monday first (from the Training week strip). */
export const WEEK_PLAN: SplitCode[] = ['PU', 'PL', 'RS', 'L1', 'PL', 'PU', 'L2'];

export const splitFor = (d: Date): SplitCode => WEEK_PLAN[weekdayMon(d)];

export const TRAINABLE: SplitCode[] = ['PU', 'PL', 'L1'];

export const MUSCLES = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'] as const;

/** XP breakdown awarded when a session is completed. */
export function sessionRewards(split: SplitCode) {
  const name = SPLITS[split].name;
  return [
    { label: '6 sets × 10', tree: 'body' as const, tag: name, xp: 60 },
    { label: 'Heavier than last time ×2', tree: 'body' as const, tag: name, xp: 30 },
    { label: 'Trained on a planned day', tree: 'grit' as const, tag: 'Grit', xp: 25 },
    { label: 'Warm-up done', tree: 'grit' as const, tag: 'Grit', xp: 10 },
  ];
}
