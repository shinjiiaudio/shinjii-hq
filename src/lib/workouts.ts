/**
 * Workouts, splits and session XP — ported from the Gym Day Picker planner.
 */
import { weekdayMon } from './time';

export type WorkoutId = 'push' | 'pull' | 'leg1' | 'upper' | 'leg2' | 'arms';
export type DayId = WorkoutId | 'rest';
export type Muscle = 'Chest' | 'Back' | 'Shoulders' | 'Arms' | 'Legs' | 'Core';
export type SplitId = 'PPL' | 'UL' | 'PPLUL' | 'ULA' | 'PPLULA' | 'PPLA';

export interface Workout {
  name: string;
  short: string;
  muscles: Muscle[];
  warm: string;
  ex: string[];
}

export const WORKOUTS: Record<WorkoutId, Workout> = {
  push: {
    name: 'Push',
    short: 'PU',
    muscles: ['Chest', 'Shoulders', 'Arms'],
    warm: 'Shoulder external rotation · Shoulder internal rotation · 90° shoulder rotation',
    ex: ['Incline chest press', 'Dips', 'Chest flys', 'Shoulder press', 'Tricep pulldowns', 'Tricep overhead extensions', 'Lateral raises', 'Forearm curls'],
  },
  pull: {
    name: 'Pull',
    short: 'PL',
    muscles: ['Back', 'Arms'],
    warm: 'PVC pipe stretch · Pull-ups',
    ex: ['Cable rear delt flys', 'Bent-over rows', 'Cable rows', 'Cable pullovers', 'Cable pulldowns', 'Bicep curls', 'Hammer curls', 'Shrugs'],
  },
  leg1: {
    name: 'Legs 1',
    short: 'L1',
    muscles: ['Legs', 'Core'],
    warm: 'Lunges · Leg swings · Bodyweight squats',
    ex: ['Back extension holds', 'Barbell squats or Leg press', 'Deadlifts', 'Calf raises', 'Leg extensions', 'Leg curls', 'Hip adductor machine', 'Hanging leg raises'],
  },
  upper: {
    name: 'Upper',
    short: 'UP',
    muscles: ['Chest', 'Back', 'Shoulders', 'Arms'],
    warm: 'PVC pipe stretch · Dumbbell external rotation · Cuban rotation',
    ex: ['Incline chest press', 'Chest flys', 'Shoulder press', 'Cable rows', 'Cable pulldowns', 'Lateral raises', 'Cable rear delt flys', 'Bicep curls', 'Tricep pulldowns'],
  },
  leg2: {
    name: 'Legs 2',
    short: 'L2',
    muscles: ['Legs'],
    warm: 'Lunges · Leg swings · Bodyweight squats',
    ex: ['Back extension holds', 'Leg press', 'Romanian deadlifts (RDL)', 'Bulgarian split squats', 'Cable step-ups', 'Calf raises', 'Leg extensions', 'Leg curls', 'Hip adductor machine'],
  },
  arms: {
    name: 'Arms & Abs',
    short: 'AR',
    muscles: ['Arms', 'Core'],
    warm: 'PVC pipe stretch',
    ex: ['Hanging leg raises', 'Incline dumbbell curls', 'Bicep curls', 'Hammer curls', 'Tricep pulldowns', 'Tricep overhead extensions', 'Forearm curls'],
  },
};

export const dayName = (d: DayId) => (d === 'rest' ? 'Rest' : WORKOUTS[d].name);
export const dayShort = (d: DayId) => (d === 'rest' ? 'RS' : WORKOUTS[d].short);

/** Weekly templates, Monday first. */
export const SPLIT_TEMPLATES: Record<SplitId, DayId[]> = {
  PPL: ['push', 'pull', 'rest', 'leg1', 'push', 'pull', 'leg2'],
  UL: ['upper', 'leg1', 'rest', 'upper', 'leg2', 'rest', 'rest'],
  PPLUL: ['push', 'pull', 'rest', 'leg1', 'upper', 'leg2', 'rest'],
  ULA: ['upper', 'leg1', 'rest', 'arms', 'upper', 'leg2', 'rest'],
  PPLULA: ['push', 'pull', 'rest', 'leg1', 'upper', 'leg2', 'arms'],
  PPLA: ['push', 'pull', 'rest', 'leg1', 'arms', 'push', 'leg2'],
};
export const SPLIT_IDS = Object.keys(SPLIT_TEMPLATES) as SplitId[];

export const splitWorkouts = (s: SplitId): WorkoutId[] => [...new Set(SPLIT_TEMPLATES[s].filter((d): d is WorkoutId => d !== 'rest'))];
export const plannedFor = (s: SplitId, d: Date): DayId => SPLIT_TEMPLATES[s][weekdayMon(d)];

/** Suggested first-session weights (kg). 0 = bodyweight. */
const BASE: Record<string, number> = {
  'Incline chest press': 50, Dips: 0, 'Chest flys': 14, 'Shoulder press': 20, 'Tricep pulldowns': 25, 'Tricep overhead extensions': 20,
  'Lateral raises': 8, 'Forearm curls': 15, 'Cable rear delt flys': 7.5, 'Bent-over rows': 50, 'Cable rows': 50, 'Cable pullovers': 25,
  'Cable pulldowns': 55, 'Bicep curls': 12, 'Hammer curls': 14, Shrugs: 30, 'Back extension holds': 0, 'Barbell squats or Leg press': 80,
  Deadlifts: 100, 'Calf raises': 60, 'Leg extensions': 45, 'Leg curls': 40, 'Hip adductor machine': 50, 'Hanging leg raises': 0,
  'Leg press': 140, 'Romanian deadlifts (RDL)': 70, 'Bulgarian split squats': 16, 'Cable step-ups': 20, 'Incline dumbbell curls': 10,
};
export const suggestedWeight = (e: string) => BASE[e] ?? 20;
export const isBodyweight = (e: string) => BASE[e] === 0;
export const weightStep = (e: string) => ((BASE[e] ?? 20) < 20 ? 1 : 2.5);
export const fmtWeight = (e: string, w: number) => (isBodyweight(e) ? (w ? `BW +${w} kg` : 'BW') : `${w} kg`);

/** Rough session length: 1.5 min per set. */
export const estMinutes = (id: WorkoutId, sets: number) => Math.round(WORKOUTS[id].ex.length * sets * 1.5);

/* ---------------- Recovery ---------------- */

export const MUSCLES: Muscle[] = ['Chest', 'Back', 'Shoulders', 'Arms', 'Legs', 'Core'];
const RECOVERY_HOURS = 72;

/** 18% right after training, back to 100% after 72h. */
export function recoveryPct(lastTrained: string | undefined, now = Date.now()): number {
  if (!lastTrained) return 100;
  const h = (now - new Date(lastTrained).getTime()) / 3_600_000;
  return Math.max(18, Math.min(100, Math.round(18 + (82 * h) / RECOVERY_HOURS)));
}

export function readiness(id: WorkoutId, trained: Partial<Record<Muscle, string>>): number {
  const m = WORKOUTS[id].muscles;
  return Math.round(m.reduce((s, k) => s + recoveryPct(trained[k]), 0) / m.length);
}

/** The split's workout for a day, or the most-recovered one on rest days. */
export function suggestFor(split: SplitId, d: Date, trained: Partial<Record<Muscle, string>>): WorkoutId {
  const planned = plannedFor(split, d);
  if (planned !== 'rest') return planned;
  return splitWorkouts(split).sort((a, b) => readiness(b, trained) - readiness(a, trained))[0];
}

/* ---------------- Session XP ---------------- */

export interface XpLine {
  label: string;
  tag: string;
  tree: 'body' | 'grit';
  xp: number;
}

export function sessionXp(o: { name: string; setsDone: number; setsTotal: number; beat: number; warm: boolean; planned: boolean }): XpLine[] {
  const lines: XpLine[] = [];
  if (!o.setsDone) return lines;
  lines.push({ label: `${o.setsDone} ${o.setsDone === 1 ? 'set' : 'sets'} × 10`, tag: o.name, tree: 'body', xp: o.setsDone * 10 });
  if (o.setsDone === o.setsTotal) lines.push({ label: 'Every set finished', tag: o.name, tree: 'body', xp: 50 });
  if (o.beat) lines.push({ label: `Heavier than last time ×${o.beat}`, tag: o.name, tree: 'body', xp: o.beat * 15 });
  if (o.planned) lines.push({ label: 'Trained on a planned day', tag: 'Grit', tree: 'grit', xp: 25 });
  if (o.warm) lines.push({ label: 'Warm-up done', tag: 'Grit', tree: 'grit', xp: 10 });
  return lines;
}
