import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePersistentState } from './persist';
import { computeTargets, DEFAULT_FUEL_GOAL, type FuelGoal, type FuelTargets } from '../lib/fuel';
import { levelOf, SKILL_TREES, type Tree } from '../lib/skills';
import { addDays, dayKey } from '../lib/time';
import { sessionRewards, type SplitCode } from '../lib/training';

export type EntryKind = 'tasks' | 'ideas' | 'notes' | 'worries';
export interface MindEntry { id: string; kind: EntryKind; text: string; day: string }
export interface Block { id: string; text: string; done: boolean }
export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export interface FoodItem { id: string; name: string; kcal: number; protein: number; carbs: number; fat: number }

export const MIND_DAILY_LIMIT = 5;
export const PROTEIN_BONUS_XP = 20;

interface GameData {
  energy: number; // 1..5
  freeUntil: number; // minutes since midnight
  gymToday: boolean;
  gymDay: string | null;
  xp: Record<Tree, number>;
  perkPoints: number;
  skills: Record<string, number>;
  streak: number;
  lastActive: string | null;
  mind: MindEntry[];
  blocks: Block[];
  blocksDay: string | null;
  fuelGoal: FuelGoal;
  meals: Record<MealKey, FoodItem[]>;
  mealsDay: string | null;
  proteinBonusDay: string | null;
}

const EMPTY_MEALS: Record<MealKey, FoodItem[]> = { breakfast: [], lunch: [], dinner: [], snacks: [] };

const INITIAL: GameData = {
  energy: 3,
  freeUntil: 18 * 60,
  gymToday: false,
  gymDay: null,
  xp: { body: 0, mind: 0, grit: 0 },
  perkPoints: 0,
  skills: {},
  streak: 0,
  lastActive: null,
  mind: [],
  blocks: [],
  blocksDay: null,
  fuelGoal: DEFAULT_FUEL_GOAL,
  meals: EMPTY_MEALS,
  mealsDay: null,
  proteinBonusDay: null,
};

const uid = () => Math.random().toString(36).slice(2, 10);

function addXp(d: GameData, gains: Partial<Record<Tree, number>>): { next: GameData; leveled: Tree[] } {
  const xp = { ...d.xp };
  const leveled: Tree[] = [];
  let perks = d.perkPoints;
  (Object.keys(gains) as Tree[]).forEach((t) => {
    const before = levelOf(xp[t]);
    xp[t] += gains[t] ?? 0;
    const after = levelOf(xp[t]);
    if (after > before) {
      leveled.push(t);
      perks += after - before;
    }
  });
  return { next: { ...d, xp, perkPoints: perks }, leveled };
}

function touchStreak(d: GameData): GameData {
  const today = dayKey();
  if (d.lastActive === today) return d;
  const yesterday = dayKey(addDays(new Date(), -1));
  return { ...d, streak: d.lastActive === yesterday ? d.streak + 1 : 1, lastActive: today };
}

function normalize(raw: GameData, today: string): GameData {
  const yesterday = dayKey(addDays(new Date(), -1));
  return {
    ...raw,
    gymToday: raw.gymDay === today && raw.gymToday,
    meals: raw.mealsDay === today ? raw.meals : EMPTY_MEALS,
    blocks: raw.blocksDay === today ? raw.blocks : [],
    streak: raw.lastActive === today || raw.lastActive === yesterday ? raw.streak : 0,
  };
}

export function useGameStore() {
  const [raw, setData] = usePersistentState<GameData>('hq.game', INITIAL);
  const today = dayKey();

  // Day-scoped data resets itself on a new day.
  const data = useMemo(() => normalize(raw, today), [raw, today]);

  const targets: FuelTargets = useMemo(() => computeTargets(data.fuelGoal), [data.fuelGoal]);

  const set = (fn: (d: GameData) => GameData) => setData((r) => fn(normalize(r, dayKey())));

  const actions = {
    setEnergy: (energy: number) => set((d) => ({ ...d, energy })),
    setFreeUntil: (freeUntil: number) => set((d) => ({ ...d, freeUntil })),
    setGymToday: (gymToday: boolean) => set((d) => ({ ...d, gymToday, gymDay: today })),

    addMindEntry(kind: EntryKind, text: string) {
      set((d) => {
        const { next } = addXp(touchStreak(d), { mind: 10 });
        return { ...next, mind: [{ id: uid(), kind, text, day: today }, ...d.mind] };
      });
    },

    setBlocks: (texts: string[]) =>
      set((d) => ({ ...d, blocksDay: today, blocks: [...d.blocks, ...texts.map((text) => ({ id: uid(), text, done: false }))] })),

    toggleBlock(id: string) {
      set((d) => {
        const blocks = d.blocks.map((b) => (b.id === id ? { ...b, done: !b.done } : b));
        const finished = blocks.find((b) => b.id === id)?.done;
        const base = { ...d, blocks, blocksDay: today };
        return finished ? addXp(touchStreak(base), { grit: 5 }).next : base;
      });
    },

    finishCurrentBlock() {
      const next = data.blocks.find((b) => !b.done);
      if (next) actions.toggleBlock(next.id);
    },

    /** Returns the trees that levelled up. */
    collectSession(split: SplitCode): Tree[] {
      const gains: Partial<Record<Tree, number>> = {};
      sessionRewards(split).forEach((r) => (gains[r.tree] = (gains[r.tree] ?? 0) + r.xp));
      const { leveled } = addXp(data, gains);
      set((d) => addXp(touchStreak(d), gains).next);
      return leveled;
    },

    spendPerk(skillId: string) {
      set((d) => {
        const skill = Object.values(SKILL_TREES).flat().flatMap((t) => t.skills).find((s) => s.id === skillId);
        const rank = d.skills[skillId] ?? 0;
        if (!skill || d.perkPoints < 1 || rank >= skill.maxRank) return d;
        return { ...d, perkPoints: d.perkPoints - 1, skills: { ...d.skills, [skillId]: rank + 1 } };
      });
    },

    setFuelGoal: (fuelGoal: FuelGoal) => set((d) => ({ ...d, fuelGoal })),

    logFood(meal: MealKey, item: Omit<FoodItem, 'id'>) {
      set((d) => {
        const meals = { ...d.meals, [meal]: [...d.meals[meal], { ...item, id: uid() }] };
        let next: GameData = { ...d, meals, mealsDay: today };
        const protein = Object.values(meals).flat().reduce((s, f) => s + f.protein, 0);
        if (protein >= targets.protein && d.proteinBonusDay !== today) {
          next = { ...addXp(touchStreak(next), { body: PROTEIN_BONUS_XP }).next, proteinBonusDay: today };
        }
        return next;
      });
    },
  };

  const mindToday = data.mind.filter((e) => e.day === today).length;
  const totals = Object.values(data.meals)
    .flat()
    .reduce((s, f) => ({ kcal: s.kcal + f.kcal, protein: s.protein + f.protein, carbs: s.carbs + f.carbs, fat: s.fat + f.fat }), {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });
  const overallLevel = levelOf(data.xp.body + data.xp.mind + data.xp.grit);

  return { ...data, targets, totals, mindToday, overallLevel, ...actions };
}

type Store = ReturnType<typeof useGameStore>;
const Ctx = createContext<Store | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const store = useGameStore();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useGame() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useGame outside GameProvider');
  return v;
}
