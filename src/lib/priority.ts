/**
 * Task effort and energy-based ordering.
 * Low energy → ease in with light tasks; high energy → tackle the heavy ones first.
 */
export type Effort = 'light' | 'medium' | 'heavy';

export const EFFORT_LABEL: Record<Effort, string> = { light: 'Light', medium: 'Medium', heavy: 'Heavy' };
export const NEXT_EFFORT: Record<Effort, Effort> = { light: 'medium', medium: 'heavy', heavy: 'light' };

const HEAVY = /\b(study|revise|exam|essay|assignment|write|writing|record|mix|master|produce|edit|project|deadline|report|presentation|deep clean|move|build|code|design|tax|taxes|interview|practi[cs]e|gym|workout|train)\b/i;
const LIGHT = /\b(laundry|dishes|text|reply|email|call|ring|message|buy|order|book|pay|pick up|grab|water|tidy|bin|bins|check|post|send|print|charge|sign|cancel|feed)\b/i;

export function guessEffort(text: string): Effort {
  if (HEAVY.test(text)) return 'heavy';
  if (LIGHT.test(text)) return 'light';
  return 'medium';
}

const ORDER: Record<number, Effort[]> = {
  1: ['light', 'medium', 'heavy'],
  2: ['light', 'medium', 'heavy'],
  3: ['medium', 'light', 'heavy'],
  4: ['heavy', 'medium', 'light'],
  5: ['heavy', 'medium', 'light'],
};

export function energyStrategy(energy: number): string {
  if (energy <= 2) return 'Low energy · light tasks first';
  if (energy === 3) return 'Steady · medium tasks first';
  return 'Charged · heavy tasks first';
}

/** Stable sort by effort rank for the given energy level. */
export function prioritise<T extends { effort: Effort; createdAt: number }>(items: T[], energy: number): T[] {
  const rank = ORDER[Math.min(5, Math.max(1, energy))];
  return [...items].sort((a, b) => rank.indexOf(a.effort) - rank.indexOf(b.effort) || a.createdAt - b.createdAt);
}
