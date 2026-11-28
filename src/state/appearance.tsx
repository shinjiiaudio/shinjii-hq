import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePersistentState } from './persist';

export type ThemeMode = 'dark' | 'light' | 'auto';
export type BackgroundId = 'midnight' | 'violet' | 'magenta' | 'ember' | 'aurora' | 'mono';

/** Three glow blobs per background: [core, edge]. */
export const BACKGROUNDS: Record<BackgroundId, { label: string; swatch: [string, string]; blobs: [string, string][] }> = {
  midnight: { label: 'Midnight', swatch: ['#2f4bff', '#7a3cff'], blobs: [['#2f4bff', '#1b1f8f'], ['#7a3cff', '#3a1a8a'], ['#c13cc9', '#4a145a']] },
  violet: { label: 'Violet', swatch: ['#7a3cff', '#d14bd8'], blobs: [['#7a3cff', '#3a1a8a'], ['#d14bd8', '#4a1456'], ['#2f4bff', '#1b1f8f']] },
  magenta: { label: 'Magenta', swatch: ['#d14bd8', '#ff5a3d'], blobs: [['#d14bd8', '#4a1456'], ['#ff5a3d', '#5a1a10'], ['#7a3cff', '#3a1a8a']] },
  ember: { label: 'Ember', swatch: ['#ff5a3d', '#ffb03a'], blobs: [['#ff5a3d', '#5a1a10'], ['#ffb03a', '#5a3a10'], ['#d14bd8', '#4a1456']] },
  aurora: { label: 'Aurora', swatch: ['#14c8a0', '#2f4bff'], blobs: [['#14c8a0', '#0a4a3a'], ['#2f4bff', '#1b1f8f'], ['#7a3cff', '#3a1a8a']] },
  mono: { label: 'Mono', swatch: ['#8a8fa8', '#2a2d3a'], blobs: [['#8a8fa8', '#2a2d3a'], ['#5a5f78', '#1a1c26'], ['#8a8fa8', '#2a2d3a']] },
};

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
  background: BackgroundId;
  glow: number; // 0..1
  accent: string; // hex
  motion: number; // 0 = still, .5 = slow, 1 = fast
  frosted: boolean;
}

const DEFAULTS: Appearance = {
  theme: 'dark',
  background: 'midnight',
  glow: 0.7,
  accent: '#d4ff4a',
  motion: 0.5,
  frosted: true,
};

export const motionLabel = (m: number) => (m < 0.17 ? 'Still' : m < 0.75 ? 'Slow' : 'Fast');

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

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = usePersistentState<Appearance>('hq.appearance', DEFAULTS);
  const system = useSystemTheme();
  const resolvedTheme = appearance.theme === 'auto' ? system : appearance.theme;

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.glass = appearance.frosted ? 'on' : 'off';
    root.dataset.motion = motionLabel(appearance.motion).toLowerCase();
    root.style.setProperty('--accent', appearance.accent);
    root.style.setProperty('--glow', String(appearance.glow));
    // Fast ≈ 12s per drift cycle, slow ≈ 40s.
    root.style.setProperty('--motion-duration', `${Math.round(60 - appearance.motion * 48)}s`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolvedTheme === 'light' ? '#f2f3fb' : '#05060c');
  }, [appearance, resolvedTheme]);

  const update = (patch: Partial<Appearance>) => setAppearance((a) => ({ ...a, ...patch }));

  return <Ctx.Provider value={{ appearance, resolvedTheme, update }}>{children}</Ctx.Provider>;
}

export function useAppearance() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAppearance outside AppearanceProvider');
  return v;
}
