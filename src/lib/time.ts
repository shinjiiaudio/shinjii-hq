export const dayKey = (d: Date = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const minutesNow = (d: Date = new Date()) => d.getHours() * 60 + d.getMinutes();

/** 1080 → "6:00pm" */
export function clock(min: number): string {
  const h24 = Math.floor(min / 60) % 24;
  const m = min % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, '0')}${h24 < 12 ? 'am' : 'pm'}`;
}

/** 1080 → "6pm" */
export function shortClock(min: number): string {
  const h24 = Math.floor(min / 60) % 24;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}${h24 < 12 ? 'am' : 'pm'}`;
}

/** 350 → "5h 50m" */
export function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Monday-first weekday index, 0..6 */
export const weekdayMon = (d: Date) => (d.getDay() + 6) % 7;

export const addDays = (d: Date, n: number) => {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
};

export const sameDay = (a: Date, b: Date) => dayKey(a) === dayKey(b);
