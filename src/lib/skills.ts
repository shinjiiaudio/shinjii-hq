export type Tree = 'body' | 'mind' | 'grit';

export const XP_PER_LEVEL = 500;

export const TREES: Record<Tree, { name: string; color: string; tone: 'lime' | 'violet' | 'ember' }> = {
  mind: { name: 'Mind', color: 'var(--tree-mind)', tone: 'violet' },
  body: { name: 'Body', color: 'var(--tree-body)', tone: 'lime' },
  grit: { name: 'Grit', color: 'var(--tree-grit)', tone: 'ember' },
};

export const TREE_ORDER: Tree[] = ['mind', 'body', 'grit'];

export interface Skill {
  id: string;
  abbr: string;
  name: string;
  maxRank: number;
}

export interface Tier {
  unlockLevel: number;
  skills: Skill[];
}

/** Tiers listed lowest-first; the UI renders them top-down from the highest. */
export const SKILL_TREES: Record<Tree, Tier[]> = {
  mind: [
    {
      unlockLevel: 1,
      skills: [
        { id: 'clear-head', abbr: 'CH', name: 'Clear Head', maxRank: 3 },
        { id: 'sorter', abbr: 'SO', name: 'Sorter', maxRank: 1 },
      ],
    },
    {
      unlockLevel: 5,
      skills: [
        { id: 'deep-dive', abbr: 'DD', name: 'Deep Dive', maxRank: 3 },
        { id: 'closer', abbr: 'CL', name: 'Closer', maxRank: 1 },
      ],
    },
    { unlockLevel: 10, skills: [{ id: 'zen-mode', abbr: 'ZM', name: 'Zen Mode', maxRank: 1 }] },
  ],
  grit: [
    {
      unlockLevel: 2,
      skills: [
        { id: 'show-up', abbr: 'SU', name: 'Show Up', maxRank: 1 },
        { id: 'warm-start', abbr: 'WS', name: 'Warm Start', maxRank: 1 },
      ],
    },
  ],
  // Body skills are earned from stats — see bodySkills.ts.
  body: [],
};

export const levelOf = (xp: number) => Math.floor(xp / XP_PER_LEVEL) + 1;
export const xpIntoLevel = (xp: number) => xp % XP_PER_LEVEL;

export function unlockableAt(tree: Tree, level: number): Skill[] {
  return SKILL_TREES[tree].filter((t) => t.unlockLevel === level).flatMap((t) => t.skills);
}
