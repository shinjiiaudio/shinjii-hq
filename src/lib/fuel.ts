export type Pace = 'slow' | 'lean' | 'fast';
export type Activity = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type Sex = 'male' | 'female';

export interface FuelGoal {
  nowKg: number;
  goalKg: number;
  pace: Pace;
  heightCm: number;
  age: number;
  activity: Activity;
  sex: Sex;
}

export const PACE_KG_PER_WEEK: Record<Pace, number> = { slow: 0.25, lean: 0.35, fast: 0.5 };

export const ACTIVITY: Record<Activity, { label: string; factor: number }> = {
  sedentary: { label: 'Sedentary', factor: 1.2 },
  light: { label: 'Light', factor: 1.375 },
  moderate: { label: 'Moderate', factor: 1.55 },
  active: { label: 'Active', factor: 1.725 },
  athlete: { label: 'Athlete', factor: 1.9 },
};

export const DEFAULT_FUEL_GOAL: FuelGoal = {
  nowKg: 53,
  goalKg: 65,
  pace: 'lean',
  heightCm: 176,
  age: 24,
  activity: 'moderate',
  sex: 'male',
};

export interface FuelTargets {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  weeks: number;
  eta: Date | null;
}

const KCAL_PER_KG = 7700;
const roundTo = (n: number, step: number) => Math.round(n / step) * step;
const floorTo = (n: number, step: number) => Math.floor(n / step) * step;

/**
 * Mifflin-St Jeor BMR × activity, plus a surplus/deficit for the chosen pace.
 * Protein 2 g/kg, fat 25% of kcal, carbs fill the rest.
 */
export function computeTargets(g: FuelGoal, from: Date = new Date()): FuelTargets {
  const bmr = 10 * g.nowKg + 6.25 * g.heightCm - 5 * g.age + (g.sex === 'male' ? 5 : -161);
  const tdee = bmr * ACTIVITY[g.activity].factor;
  const diff = g.goalKg - g.nowKg;
  const pace = PACE_KG_PER_WEEK[g.pace];
  const daily = (pace * KCAL_PER_KG) / 7;
  const kcal = Math.max(1200, roundTo(tdee + Math.sign(diff) * daily, 10));
  const protein = roundTo(2 * g.nowKg, 5);
  const fat = floorTo((kcal * 0.25) / 9, 5);
  const carbs = Math.max(0, floorTo((kcal - protein * 4 - fat * 9) / 4, 5));
  const weeks = diff === 0 ? 0 : Math.round(Math.abs(diff) / pace);
  const eta = diff === 0 ? null : new Date(from.getTime() + (Math.abs(diff) / pace) * 7 * 86_400_000);
  return { kcal, protein, carbs, fat, weeks, eta };
}

/** "late Jul 2027" */
export function describeEta(d: Date): string {
  const part = d.getDate() <= 10 ? 'early' : d.getDate() <= 20 ? 'mid' : 'late';
  return `${part} ${d.toLocaleString('en', { month: 'short' })} ${d.getFullYear()}`;
}

export const fmt = (n: number) => n.toLocaleString('en');
