import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePersistentState } from './persist';
import type { Harmony } from '../lib/color';

export type ThemeMode = 'dark' | 'light' | 'auto';

/** Quick-start palettes (1–4 colours each). */
export const PALETTE_PRESETS: { id: string; label: string; colors: string[] }[] = [
  { id: 'midnight', label: 'Midnight', colors: ['#2f4bff', '#7a3cff', '#c13cc9'] },
  { id: 'violet', label: 'Violet', colors: ['#7a3cff', '#d14bd8', '#2f4bff'] },
  { id: 'magenta', label: 'Magenta', colors: ['#d14bd8', '#ff5a3d', '#7a3cff'] },
  { id: 'ember', label: 'Ember', colors: ['#ff5a3d', '#ffb03a', '#d14bd8'] },
  { id: 'aurora', label: 'Aurora', colors: ['#14c8a0', '#2f4bff', '#7a3cff'] },
  { id: 'mono', label: 'Mono', colors: ['#8a8fa8'] },
];

export const ACCENTS = [
  { id: 'lime', label: 'Lime', color: '#d4ff4a' },
  { id: 'violet', label: 'Violet', color: '#a98bff' },
  { id: 'ember', label: 'Ember', color: '#ff5a3d' },
  { id: 'red', label: 'Red', color: '#ff3b3b' },
  { id: 'ice', label: 'Ice', color: '#7fd3ff' },
  { id: 'white', label: 'White', color: '#ffffff' },
] as const;

export interface Appearance {
  theme: ThemeMode;
  palette: string[]; // 1..4 hex colours for the background
  harmony: Harmony;
  glow: number; // 0..1
  accent: string;
  motion: number; // 0 = still … 1 = fastest
}

const DEFAULTS: Appearance = {
  theme: 'dark',
  palette: PALETTE_PRESETS[0].colors,
  harmony: 'custom',
  glow: 0.7,
  accent: '#d4ff4a',
  motion: 0.5,
};

export const motionLabel = (m: number) => (m < 0.05 ? 'Still' : m < 0.4 ? 'Slow' : m < 0.75 ? 'Flowing' : 'Fast');

/** Seconds per drift cycle: 36s at the slow end, 5s at full speed. */
export const motionSeconds = (m: number) => Math.round((36 - m * 31) * 10) / 10;

const Ctx = createContext<{
  appearance: Appearance;
  resolvedTheme: 'dark' | 'light';
  update: (patch: Partial<Appearance>) => void;
} | null>(null);

function useSystemTheme() {
  const query = '(prefers-color-scheme: light)';
  const [light, setLight] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mq = window.matchMedia?.(query);
    if (!mq) return;
    const fn = (e: MediaQueryListEvent) => setLight(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, []);
  return light ? 'light' : 'dark';
}

/** Carry over settings saved before palettes existed. */
function migrate(a: Appearance & { background?: string; frosted?: boolean }): Appearance {
  const { background, frosted: _frosted, ...rest } = a;
  void _frosted;
  if (!a.palette?.length && background) {
    const preset = PALETTE_PRESETS.find((p) => p.id === background);
    return { ...rest, palette: preset?.colors ?? DEFAULTS.palette };
  }
  return { ...DEFAULTS, ...rest };
}

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [stored, setAppearance] = usePersistentState<Appearance>('hq.appearance', DEFAULTS);
  const appearance = migrate(stored);
  const system = useSystemTheme();
  const resolvedTheme = appearance.theme === 'auto' ? system : appearance.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.motion = appearance.motion < 0.05 ? 'still' : 'moving';
    root.style.setProperty('--accent', appearance.accent);
    root.style.setProperty('--glow', String(appearance.glow));
    root.style.setProperty('--motion-duration', `${motionSeconds(appearance.motion)}s`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolvedTheme === 'light' ? '#f2f3fb' : '#05060c');
  }, [appearance.accent, appearance.glow, appearance.motion, resolvedTheme]);

  const update = (patch: Partial<Appearance>) => setAppearance((a) => ({ ...migrate(a), ...patch }));

  return <Ctx.Provider value={{ appearance, resolvedTheme, update }}>{children}</Ctx.Provider>;
}

export function useAppearance() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppearance outside AppearanceProvider');
  return v;
}
