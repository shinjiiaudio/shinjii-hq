/** Small colour helpers for the background palette wheel. */

export interface Hsv {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
}

const clamp = (n: number, a = 0, b = 1) => Math.min(b, Math.max(a, n));

export function hexToHsv(hex: string): Hsv {
  const m = hex.replace('#', '').match(/^([0-9a-f]{6})$/i);
  if (!m) return { h: 0, s: 0, v: 1 };
  const n = parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return `#${[f(5), f(3), f(1)].map((x) => Math.round(clamp(x) * 255).toString(16).padStart(2, '0')).join('')}`;
}

export const isHex = (s: string) => /^#[0-9a-f]{6}$/i.test(s);

/** Mix a colour toward black (amount 0..1). */
export function shade(hex: string, amount: number): string {
  const c = hexToHsv(hex);
  return hsvToHex({ ...c, v: c.v * (1 - amount) });
}

/** Rotate hue / shift saturation-value, for single-colour schemes. */
export function shift(hex: string, dh: number, dv = 0, ds = 0): string {
  const c = hexToHsv(hex);
  return hsvToHex({ h: (c.h + dh + 360) % 360, s: clamp(c.s + ds), v: clamp(c.v + dv) });
}

export type Harmony = 'custom' | 'analogous' | 'complementary' | 'triad' | 'square';

export const HARMONIES: { value: Harmony; label: string }[] = [
  { value: 'custom', label: 'Free' },
  { value: 'analogous', label: 'Analog' },
  { value: 'complementary', label: 'Compl.' },
  { value: 'triad', label: 'Triad' },
  { value: 'square', label: 'Square' },
];

/** Hue offsets from the base colour for each slot. */
export const HARMONY_OFFSETS: Record<Exclude<Harmony, 'custom'>, number[]> = {
  analogous: [0, 30, -30, 60],
  complementary: [0, 180, 30, 210],
  triad: [0, 120, 240, 60],
  square: [0, 90, 180, 270],
};

export function harmonize(base: string, harmony: Exclude<Harmony, 'custom'>, count: number): string[] {
  const c = hexToHsv(base);
  return HARMONY_OFFSETS[harmony].slice(0, count).map((o) => hsvToHex({ ...c, h: (c.h + o + 360) % 360 }));
}
