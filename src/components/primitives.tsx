import type { CSSProperties, ElementType, HTMLAttributes, ReactNode } from 'react';

type Tone = 'blue' | 'magenta' | 'ember' | 'violet' | 'lime' | 'indigo';

/** Frosted glass surface. */
export function Glass({
  as: Tag = 'section',
  radius = 26,
  padding = 16,
  className = '',
  style,
  children,
  ...rest
}: {
  as?: ElementType;
  radius?: number;
  padding?: number | string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  return (
    <Tag className={`glass ${className}`} style={{ borderRadius: radius, padding, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

/** Vivid gradient card with dot-matrix texture. */
export function Hero({
  tone,
  radius = 34,
  padding = 18,
  className = '',
  style,
  children,
  ...rest
}: {
  tone: Tone;
  radius?: number;
  padding?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
} & HTMLAttributes<HTMLElement>) {
  return (
    <section className={`hero hero--${tone} ${className}`} style={{ borderRadius: radius, padding, ...style }} {...rest}>
      <div className="stack">{children}</div>
    </section>
  );
}

export function Logo() {
  return (
    <span aria-label="HQ" role="img" className="logo">
      <span />
      <span />
      <span />
      <span />
    </span>
  );
}

export function LevelPill({ level }: { level: number }) {
  return (
    <span className="level-pill glass" aria-label={`Level ${level}`}>
      LV<span className="level-pill__num">{level}</span>
    </span>
  );
}

/**
 * Dotted track with a glowing fill and tick. Pass `onChange` to make it a
 * slider (an invisible native range input sits on top for a11y).
 */
export function DotBar({
  value,
  color = 'var(--text)',
  height = 12,
  label,
  onChange,
  step = 0.01,
}: {
  value: number;
  color?: string;
  height?: number;
  label?: string;
  onChange?: (v: number) => void;
  step?: number;
}) {
  const pct = `${Math.max(0, Math.min(1, value)) * 100}%`;
  return (
    <div
      className="dotbar"
      style={{ '--bar': color, height } as CSSProperties}
      role={onChange ? undefined : 'progressbar'}
      aria-label={onChange ? undefined : label}
      aria-valuemin={onChange ? undefined : 0}
      aria-valuemax={onChange ? undefined : 100}
      aria-valuenow={onChange ? undefined : Math.round(value * 100)}
    >
      <div className="dotbar__track" />
      <div className="dotbar__fill" style={{ width: pct }} />
      <div className="dotbar__tick" style={{ left: pct }} />
      {onChange && (
        <input
          type="range"
          min={0}
          max={1}
          step={step}
          value={value}
          aria-label={label}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      )}
    </div>
  );
}

export function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" onClick={() => onChange(!checked)}>
      <span className="switch__knob" />
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented glass" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" role="radio" aria-checked={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Labelled XP bar: "Body ........ 0/500". */
export function XpBar({ name, color, current, max }: { name: string; color: string; current: number; max: number }) {
  return (
    <div style={{ display: 'grid', gap: 6 }}>
      <div className="row row--baseline">
        <span className="label" style={{ color }}>
          {name}
        </span>
        <span style={{ fontSize: 11 }}>
          {current} / {max}
        </span>
      </div>
      <DotBar value={current / max} color={color} label={`${name} XP`} />
    </div>
  );
}

/**
 * Hemisphere of dots (the "readiness" dome on workout cards).
 * Regenerates the design's 9-row, 199-dot figure.
 */
const DOME_ROWS = [9, 15, 19, 23, 25, 25, 27, 27, 29];
export function DotDome({ width = 120 }: { width?: number }) {
  const dots: ReactNode[] = [];
  DOME_ROWS.forEach((count, i) => {
    const y = 10 + i * 8.887;
    const opacity = 0.35 + i * 0.066;
    const x0 = 50 - ((count - 1) * 3.2) / 2;
    for (let j = 0; j < count; j++) {
      dots.push(<circle key={`${i}-${j}`} cx={x0 + j * 3.2} cy={y} r={0.75} fill="#fff" opacity={opacity} />);
    }
  });
  return (
    <svg viewBox="0 0 100 90" style={{ display: 'block', width, height: 'auto' }} aria-hidden="true">
      {dots}
    </svg>
  );
}
