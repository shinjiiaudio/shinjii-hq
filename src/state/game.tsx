import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { usePersistentState } from './persist';
import { computeTargets, DEFAULT_FUEL_GOAL, type FuelGoal, type FuelTargets } from '../lib/fuel';
import { levelOf, SKILL_TREES, type Tree } from '../lib/skills';
import { addDays, dayKey } from '../lib/time';
import { guessEffort, NEXT_EFFORT, prioritise, type Effort } from '../lib/priority';
import { parseDump, type Kind } from '../lib/dump';
import { BODY_RANK_XP, BODY_SKILLS, rankOf, type BodyStats, type LiftLog } from '../lib/bodySkills';
import {
  sessionXp,
  suggestedWeight,
  suggestFor,
  WORKOUTS,
  type Muscle,
  type SplitId,
  type WorkoutId,
  type XpLine,
} from '../lib/workouts';

export type { Kind } from '../lib/dump';
export type MealKey = 'breakfast' | 'lunch' | 'dinner' | 'snacks';
export interface FoodItem { id: string; name: string; kcal: number; protein: number; carbs: number; fat: number }

/** One thing from the brain dump. Tasks can sit in today's Plan. */
export interface Item {
  id: string;
  kind: Kind;
  text: string;
  done: boolean;
  doneDay: string | null;
  effort: Effort;
  createdAt: number;
  inPlan: boolean;
  /** Scheduled day (from the calendar); joins the Plan on that day. */
  due: string | null;
  time: string | null;
}

export interface Profile {
  name: string;
  photo: string | null; // small data URL
}

export interface ActiveSession {
  id: WorkoutId;
  startedAt: number;
  sets: boolean[][];
  w: number[];
  warm: boolean;
  planned: boolean;
}

export interface SessionSummary {
  name: string;
  minutes: number;
  lines: XpLine[];
  total: number;
  lifts: { e: string; from: number; to: number }[];
}

export const PROTEIN_BONUS_XP = 20;

interface GameData {
  energy: number;
  freeUntil: number;
  /** Gym sessions you booked yourself, by day. Nothing is booked automatically. */
  gymPlans: Record<string, WorkoutId>;
  profile: Profile;
  bestStreak: number;
  xp: Record<Tree, number>;
  perkPoints: number;
  skills: Record<string, number>;
  streak: number;
  lastActive: string | null;
  items: Item[];
  planDay: string | null;
  fuelGoal: FuelGoal;
  startKg: number;
  weighIns: { day: string; kg: number }[];
  meals: Record<MealKey, FoodItem[]>;
  mealsDay: string | null;
  proteinBonusDay: string | null;
  proteinDays: string[];
  split: SplitId;
  setsPerExercise: number;
  liftLogs: Record<string, LiftLog[]>;
  trained: Partial<Record<Muscle, string>>;
  sessions: { day: string; id: WorkoutId; minutes: number; xp: number }[];
  active: ActiveSession | null;
  lastSummary: SessionSummary | null;
  bodyAwarded: Record<string, number>;
  pendingLevelUps: Tree[];
}

const EMPTY_MEALS: Record<MealKey, FoodItem[]> = { breakfast: [], lunch: [], dinner: [], snacks: [] };

const INITIAL: GameData = {
  energy: 3,
  freeUntil: 18 * 60,
  gymPlans: {},
  profile: { name: '', photo: null },
  bestStreak: 0,
  xp: { body: 0, mind: 0, grit: 0 },
  perkPoints: 0,
  skills: {},
  streak: 0,
  lastActive: null,
  items: [],
  planDay: null,
  fuelGoal: DEFAULT_FUEL_GOAL,
  startKg: DEFAULT_FUEL_GOAL.nowKg,
  weighIns: [],
  meals: EMPTY_MEALS,
  mealsDay: null,
  proteinBonusDay: null,
  proteinDays: [],
  split: 'PPL',
  setsPerExercise: 5,
  liftLogs: {},
  trained: {},
  sessions: [],
  active: null,
  lastSummary: null,
  bodyAwarded: {},
  pendingLevelUps: [],
};

const uid = () => Math.random().toString(36).slice(2, 10);

/** Adds XP; any level-ups queue a Level up popup and a perk point. */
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
  const pendingLevelUps = [...d.pendingLevelUps, ...leveled.filter((t) => !d.pendingLevelUps.includes(t))];
  return { next: { ...d, xp, perkPoints: perks, pendingLevelUps }, leveled };
}

function touchStreak(d: GameData): GameData {
  const today = dayKey();
  if (d.lastActive === today) return d;
  const yesterday = dayKey(addDays(new Date(), -1));
  const streak = d.lastActive === yesterday ? d.streak + 1 : 1;
  return { ...d, streak, bestStreak: Math.max(d.bestStreak ?? 0, streak), lastActive: today };
}

const statsOf = (d: GameData): BodyStats => ({
  logs: d.liftLogs,
  weighIns: d.weighIns,
  startKg: d.startKg,
  goalKg: d.fuelGoal.goalKg,
  proteinDays: d.proteinDays,
});

/** Body skills rank up on their own; each new rank pays out XP once. */
function awardBodyRanks(d: GameData): GameData {
  const stats = statsOf(d);
  let gain = 0;
  const awarded = { ...d.bodyAwarded };
  for (const s of BODY_SKILLS) {
    const r = rankOf(s, stats);
    if (r > (awarded[s.id] ?? 0)) {
      gain += (r - (awarded[s.id] ?? 0)) * BODY_RANK_XP;
      awarded[s.id] = r;
    }
  }
  return gain ? { ...addXp(d, { body: gain }).next, bodyAwarded: awarded } : d;
}

interface Legacy {
  mind?: { id: string; kind: Kind; text: string }[];
  blocks?: { id: string; text: string; done: boolean }[];
  gymToday?: boolean;
  gymDay?: string | null;
}

function normalize(raw: GameData & Legacy, today: string): GameData {
  const yesterday = dayKey(addDays(new Date(), -1));
  const base: GameData = { ...INITIAL, ...raw };

  // Carry over entries saved by the first version of the app.
  if (!raw.items && (raw.mind?.length || raw.blocks?.length)) {
    const now = Date.now();
    base.items = [
      ...(raw.mind ?? []).map((m, i) => ({ id: m.id, kind: m.kind, text: m.text, done: false, doneDay: null, effort: guessEffort(m.text), createdAt: now - i, inPlan: false, due: null, time: null })),
      ...(raw.blocks ?? []).map((b, i) => ({ id: b.id, kind: 'tasks' as Kind, text: b.text, done: b.done, doneDay: b.done ? today : null, effort: guessEffort(b.text), createdAt: now + i, inPlan: !b.done, due: null, time: null })),
    ];
  }
  delete (base as Legacy).mind;
  delete (base as Legacy).blocks;
  delete (base as Legacy).gymToday;
  delete (base as Legacy).gymDay;

  let items = base.items.map((i) => ({ ...i, due: i.due ?? null, time: i.time ?? null }));
  if (base.planDay !== today) {
    // New day: finished tasks leave the plan, open ones carry over,
    // and tasks scheduled for today join it.
    items = items.map((i) => (i.inPlan && i.done ? { ...i, inPlan: false } : !i.done && i.due === today ? { ...i, inPlan: true } : i));
  }

  return {
    ...base,
    items,
    planDay: today,
    meals: base.mealsDay === today ? base.meals : EMPTY_MEALS,
    streak: base.lastActive === today || base.lastActive === yesterday ? base.streak : 0,
  };
}

const DONE_XP: Record<Kind, Partial<Record<Tree, number>>> = {
  tasks: { grit: 5 },
  ideas: { mind: 5 },
  worries: { mind: 10 },
  notes: {},
};

export function useGameStore() {
  const [raw, setData] = usePersistentState<GameData>('hq.game', INITIAL);
  const today = dayKey();
  const data = useMemo(() => normalize(raw, today), [raw, today]);
  const targets: FuelTargets = useMemo(() => computeTargets(data.fuelGoal), [data.fuelGoal]);

  const set = (fn: (d: GameData) => GameData) => setData((r) => awardBodyRanks(fn(normalize(r, dayKey()))));

  const newItem = (kind: Kind, text: string, inPlan: boolean, i = 0, due: string | null = null, time: string | null = null): Item => ({
    id: uid(),
    kind,
    text,
    done: false,
    doneDay: null,
    effort: guessEffort(text),
    createdAt: Date.now() + i,
    inPlan,
    due,
    time,
  });

  const bookToday = (d: GameData): GameData =>
    d.gymPlans[today] ? d : { ...d, gymPlans: { ...d.gymPlans, [today]: suggestFor(d.split, new Date(), d.trained) } };

  const planItems = data.items.filter((i) => i.inPlan);
  const planOpen = prioritise(
    planItems.filter((i) => !i.done),
    data.energy,
  );

  const actions = {
    setEnergy: (energy: number) => set((d) => ({ ...d, energy })),
    setFreeUntil: (freeUntil: number) => set((d) => ({ ...d, freeUntil })),
    /** HUD toggle: book or unbook today's gym session in the calendar. */
    setGymToday: (on: boolean) =>
      set((d) => {
        if (on) return bookToday(d);
        const gymPlans = { ...d.gymPlans };
        delete gymPlans[today];
        return { ...d, gymPlans };
      }),

    bookGym: (day: string, id: WorkoutId) => set((d) => ({ ...d, gymPlans: { ...d.gymPlans, [day]: id } })),
    unbookGym: (day: string) =>
      set((d) => {
        const gymPlans = { ...d.gymPlans };
        delete gymPlans[day];
        return { ...d, gymPlans };
      }),

    /** Calendar: a task scheduled for a day (and optional time). */
    addCalendarTask(day: string, text: string, time: string | null) {
      if (!text.trim()) return;
      set((d) => ({ ...d, items: [newItem('tasks', text.trim(), day === today, 0, day, time), ...d.items] }));
    },

    setProfile: (patch: Partial<Profile>) => set((d) => ({ ...d, profile: { ...d.profile, ...patch } })),

    /* ---------- Brain dump & plan ---------- */

    /** Files a free-text dump across the app. Returns what happened. */
    dump(text: string) {
      const r = parseDump(text);
      set((d) => {
        let next: GameData = { ...d, items: [...r.items.map((it, i) => newItem(it.kind, it.text, it.kind === 'tasks', i)), ...d.items] };
        if (r.until !== null) next.freeUntil = r.until;
        if (r.gym) next = bookToday(next);
        if (r.energy !== null) next.energy = r.energy;
        if (r.weighKg !== null) next = withWeighIn(next, r.weighKg);
        const mindXp = Math.min(25, 5 * r.items.length);
        return mindXp ? addXp(touchStreak(next), { mind: mindXp }).next : next;
      });
      return r;
    },

    /** Plan composer: everything typed there is a task for today. */
    addPlanTasks(text: string) {
      const r = parseDump(text);
      set((d) => {
        const next: GameData = { ...d, items: [...r.items.map((it, i) => newItem('tasks', it.text, true, i)), ...d.items] };
        if (r.until !== null) next.freeUntil = r.until;
        return next;
      });
    },

    toggleItem(id: string) {
      set((d) => {
        const item = d.items.find((i) => i.id === id);
        if (!item) return d;
        const done = !item.done;
        let items = d.items.map((i) => (i.id === id ? { ...i, done, doneDay: done ? today : null } : i));
        // Clear the run as soon as every block in it is done.
        const plan = items.filter((i) => i.inPlan);
        if (done && plan.length && plan.every((i) => i.done)) items = items.map((i) => (i.inPlan ? { ...i, inPlan: false } : i));
        const next = { ...d, items };
        return done ? addXp(touchStreak(next), DONE_XP[item.kind]).next : next;
      });
    },

    finishTop() {
      if (planOpen[0]) actions.toggleItem(planOpen[0].id);
    },

    clearDone: () => set((d) => ({ ...d, items: d.items.map((i) => (i.inPlan && i.done ? { ...i, inPlan: false } : i)) })),

    pullTasksIntoPlan: () => set((d) => ({ ...d, items: d.items.map((i) => (i.kind === 'tasks' && !i.done ? { ...i, inPlan: true } : i)) })),

    setKind: (id: string, kind: Kind) => set((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, kind, inPlan: kind === 'tasks' ? i.inPlan || !i.done : false } : i)) })),

    cycleEffort: (id: string) => set((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, effort: NEXT_EFFORT[i.effort] } : i)) })),

    removeItem: (id: string) => set((d) => ({ ...d, items: d.items.filter((i) => i.id !== id) })),

    /* ---------- Gym ---------- */

    setSplit: (split: SplitId) => set((d) => ({ ...d, split })),
    setSetsPerExercise: (n: number) =>
      set((d) => ({
        ...d,
        setsPerExercise: n,
        active: d.active ? { ...d.active, sets: d.active.sets.map((s) => Array.from({ length: n }, (_, i) => s[i] ?? false)) } : null,
      })),

    lastWeight(e: string): number | null {
      return data.liftLogs[e]?.at(-1)?.w ?? null;
    },

    startSession(id: WorkoutId, planned: boolean) {
      set((d) => {
        if (d.active?.id === id) return d;
        return {
          ...d,
          active: {
            id,
            planned,
            startedAt: Date.now(),
            warm: false,
            sets: WORKOUTS[id].ex.map(() => Array(d.setsPerExercise).fill(false)),
            w: WORKOUTS[id].ex.map((e) => d.liftLogs[e]?.at(-1)?.w ?? suggestedWeight(e)),
          },
        };
      });
    },

    updateSession: (fn: (a: ActiveSession) => ActiveSession) => set((d) => (d.active ? { ...d, active: fn(d.active) } : d)),

    discardSession: () => set((d) => ({ ...d, active: null })),

    /** Logs weights, applies XP and stores a summary for the Session complete sheet. */
    finishSession() {
      set((d) => {
        const a = d.active;
        if (!a) return d;
        const w = WORKOUTS[a.id];
        const minutes = Math.max(1, Math.round((Date.now() - a.startedAt) / 60000));
        const did = w.ex
          .map((e, i) => ({ e, i, done: a.sets[i].filter(Boolean).length, prev: d.liftLogs[e]?.at(-1)?.w ?? null }))
          .filter((x) => x.done > 0);
        const setsDone = did.reduce((n, x) => n + x.done, 0);
        const setsTotal = a.sets.reduce((n, s) => n + s.length, 0);
        const beat = did.filter((x) => x.prev !== null && a.w[x.i] > x.prev).length;
        // The planned-day bonus counts once per day.
        const planned = a.planned && !d.sessions.some((x) => x.day === today);
        const lines = sessionXp({ name: w.name, setsDone, setsTotal, beat, warm: a.warm, planned });
        const gains: Partial<Record<Tree, number>> = {};
        lines.forEach((l) => (gains[l.tree] = (gains[l.tree] ?? 0) + l.xp));
        const total = lines.reduce((n, l) => n + l.xp, 0);

        const liftLogs = { ...d.liftLogs };
        did.forEach((x) => (liftLogs[x.e] = [...(liftLogs[x.e] ?? []), { day: today, w: a.w[x.i], sets: x.done }]));
        const trained = { ...d.trained };
        const nowIso = new Date().toISOString();
        w.muscles.forEach((m) => (trained[m] = nowIso));

        const res = addXp(touchStreak({ ...d, liftLogs, trained }), gains);
        return {
          ...res.next,
          active: null,
          sessions: [{ day: today, id: a.id, minutes, xp: total }, ...d.sessions].slice(0, 200),
          lastSummary: {
            name: w.name,
            minutes,
            lines,
            total,
            lifts: did.filter((x) => x.prev !== null).map((x) => ({ e: x.e, from: x.prev as number, to: a.w[x.i] })),
          },
        };
      });
    },

    ackLevelUp: () => set((d) => ({ ...d, pendingLevelUps: d.pendingLevelUps.slice(1) })),

    spendPerk(skillId: string) {
      set((d) => {
        const skill = Object.values(SKILL_TREES).flat().flatMap((t) => t.skills).find((s) => s.id === skillId);
        const rank = d.skills[skillId] ?? 0;
        if (!skill || d.perkPoints < 1 || rank >= skill.maxRank) return d;
        return { ...d, perkPoints: d.perkPoints - 1, skills: { ...d.skills, [skillId]: rank + 1 } };
      });
    },

    /* ---------- Fuel ---------- */

    setFuelGoal: (fuelGoal: FuelGoal) =>
      set((d) => {
        const latest = d.weighIns.at(-1)?.kg ?? d.fuelGoal.nowKg;
        const next = { ...d, fuelGoal };
        return fuelGoal.nowKg !== latest ? withWeighIn(next, fuelGoal.nowKg) : next;
      }),

    logWeighIn: (kg: number) => set((d) => withWeighIn(d, kg)),

    logFood(meal: MealKey, item: Omit<FoodItem, 'id'>) {
      set((d) => {
        const meals = { ...d.meals, [meal]: [...d.meals[meal], { ...item, id: uid() }] };
        let next: GameData = { ...d, meals, mealsDay: today };
        const protein = Object.values(meals).flat().reduce((s, f) => s + f.protein, 0);
        if (protein >= targets.protein && d.proteinBonusDay !== today) {
          next = { ...addXp(touchStreak(next), { body: PROTEIN_BONUS_XP }).next, proteinBonusDay: today, proteinDays: [...d.proteinDays, today] };
        }
        return next;
      });
    },
  };

  function withWeighIn(d: GameData, kg: number): GameData {
    const weighIns = [...d.weighIns.filter((w) => w.day !== today), { day: today, kg }];
    return { ...d, weighIns, fuelGoal: { ...d.fuelGoal, nowKg: kg } };
  }

  const totals = Object.values(data.meals)
    .flat()
    .reduce((s, f) => ({ kcal: s.kcal + f.kcal, protein: s.protein + f.protein, carbs: s.carbs + f.carbs, fat: s.fat + f.fat }), {
      kcal: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
    });
  const overallLevel = levelOf(data.xp.body + data.xp.mind + data.xp.grit);
  const doneToday = data.items.filter((i) => i.kind === 'tasks' && i.doneDay === today).length;
  const openTasks = data.items.filter((i) => i.kind === 'tasks' && !i.done).length;
  const trainedToday = data.sessions.some((s) => s.day === today);
  const gymToday = !!data.gymPlans[today] || trainedToday;

  return {
    ...data,
    targets,
    totals,
    overallLevel,
    planItems,
    planOpen,
    doneToday,
    openTasks,
    gymToday,
    trainedToday,
    bodyStats: statsOf(data),
    ...actions,
  };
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
