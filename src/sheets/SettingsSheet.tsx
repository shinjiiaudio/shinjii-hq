import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ColorWheel } from '../components/ColorWheel';
import { DotBar, Segmented } from '../components/primitives';
import { Sheet, SheetHeader } from '../components/Sheet';
import { ACCENTS, motionLabel, PALETTE_PRESETS, useAppearance, type ThemeMode } from '../state/appearance';
import { HARMONIES, HARMONY_OFFSETS, harmonize, hexToHsv, hsvToHex, isHex, shift, type Harmony } from '../lib/color';

function ThemePreview({ mode, active, onClick }: { mode: 'dark' | 'light'; active: boolean; onClick: () => void }) {
  const dark = mode === 'dark';
  return (
    <button
      type="button"
      aria-label={`${dark ? 'Dark' : 'Light'} theme`}
      aria-pressed={active}
      onClick={onClick}
      style={{
        flex: 1,
        height: 84,
        padding: 0,
        borderRadius: 16,
        position: 'relative',
        overflow: 'hidden',
        border: active ? '2px solid var(--text)' : '1px solid var(--line)',
        background: dark ? 'radial-gradient(90% 80% at 80% 0%,#2f4bff,#05060c 70%)' : 'radial-gradient(90% 80% at 80% 0%,#b9c4ff,#f2f3fb 70%)',
      }}
    >
      <span
        style={{
          position: 'absolute',
          left: 10,
          right: 10,
          bottom: 10,
          height: 26,
          borderRadius: 999,
          background: dark ? 'rgba(255,255,255,.14)' : 'rgba(10,12,30,.08)',
          border: `1px solid ${dark ? 'rgba(255,255,255,.2)' : 'rgba(10,12,30,.12)'}`,
        }}
      />
      <span style={{ position: 'absolute', left: 10, top: 8, fontSize: 9, color: dark ? '#fff' : '#0b0b12' }}>{dark ? 'DARK' : 'LIGHT'}</span>
    </button>
  );
}

const gradientOf = (colors: string[]) =>
  colors.length === 1 ? colors[0] : `conic-gradient(${colors.map((c, i) => `${c} ${(i / colors.length) * 100}% ${((i + 1) / colors.length) * 100}%`).join(', ')})`;

/** 1–4 background colours picked on a colour wheel, optionally locked to a harmony. */
function PaletteEditor() {
  const { appearance: a, update } = useAppearance();
  const palette = a.palette;
  const n = palette.length;
  const [sel, setSel] = useState(0);
  const [hexText, setHexText] = useState(palette[0]);
  const linked = a.harmony !== 'custom' && n > 1;
  const i = Math.min(sel, n - 1);
  useEffect(() => setHexText(palette[i]), [palette, i]);

  /** Apply a colour to slot i, respecting the harmony lock. */
  const setSlot = (slot: number, hex: string) => {
    if (a.harmony !== 'custom' && n > 1) {
      const off = HARMONY_OFFSETS[a.harmony][slot];
      update({ palette: harmonize(shift(hex, -off), a.harmony, n) });
    } else {
      update({ palette: palette.map((c, k) => (k === slot ? hex : c)) });
    }
  };

  const setCount = (k: number) => {
    let next: string[];
    if (a.harmony !== 'custom') next = harmonize(palette[0], a.harmony, k);
    else if (k <= n) next = palette.slice(0, k);
    else next = [...palette, ...Array.from({ length: k - n }, (_, j) => shift(palette[n - 1], 50 * (j + 1)))];
    update({ palette: next });
    setSel(Math.min(sel, k - 1));
  };

  const setHarmony = (h: Harmony) => update({ harmony: h, palette: h === 'custom' ? palette : harmonize(palette[0], h, n) });

  const brightness = hexToHsv(palette[i]).v;
  const setBrightness = (v: number) =>
    update({ palette: linked ? palette.map((c) => hsvToHex({ ...hexToHsv(c), v })) : palette.map((c, k) => (k === i ? hsvToHex({ ...hexToHsv(c), v }) : c)) });

  return (
    <div className="stack" style={{ gap: 12 }}>
      <div className="row">
        <span className="label label--strong">Background colours</span>
        <div style={{ width: 150 }}>
          <Segmented<string> label="Number of colours" value={String(n)} onChange={(v) => setCount(Number(v))} options={['1', '2', '3', '4'].map((v) => ({ value: v, label: v }))} />
        </div>
      </div>

      {n > 1 && <Segmented<Harmony> label="Colour scheme" value={a.harmony} onChange={setHarmony} options={HARMONIES} />}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div role="radiogroup" aria-label="Edit colour" style={{ display: 'flex', gap: 8 }}>
          {palette.map((c, k) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={k === i}
              aria-label={`Colour ${k + 1}`}
              onClick={() => setSel(k)}
              style={{ width: 34, height: 34, borderRadius: '50%', background: c, border: k === i ? '2px solid var(--text)' : '1px solid var(--line)', boxShadow: k === i ? '0 0 0 3px rgba(255,255,255,.15)' : 'none' }}
            />
          ))}
        </div>
        <label style={{ marginLeft: 'auto' }}>
          <span className="sr-only">Hex code for colour {i + 1}</span>
          <input
            className="field"
            style={{ width: 104, height: 36, fontSize: 14, padding: '0 12px', fontVariantNumeric: 'tabular-nums' }}
            value={hexText}
            maxLength={7}
            onChange={(e) => {
              const t = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
              setHexText(t);
              if (isHex(t)) setSlot(i, t.toLowerCase());
            }}
          />
        </label>
      </div>

      <div style={{ display: 'grid', justifyItems: 'center', padding: '6px 0' }}>
        <ColorWheel
          colors={palette}
          selected={i}
          linked={linked}
          onSelect={setSel}
          onPick={(slot, hs) => setSlot(slot, hsvToHex({ ...hs, v: hexToHsv(palette[slot]).v || 1 }))}
        />
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <div className="row">
          <span className="label">Brightness{linked ? '' : ` · colour ${i + 1}`}</span>
          <span className="label">{Math.round(brightness * 100)}%</span>
        </div>
        <DotBar value={brightness} height={14} label="Brightness" onChange={(v) => setBrightness(Math.max(0.15, v))} />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {PALETTE_PRESETS.map((p) => (
          <button key={p.id} type="button" className="chip" onClick={() => update({ palette: p.colors, harmony: 'custom' })} style={{ gap: 6 }}>
            <span aria-hidden="true" style={{ width: 14, height: 14, borderRadius: '50%', background: gradientOf(p.colors) }} />
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { appearance: a, resolvedTheme, update } = useAppearance();

  return (
    <Sheet label="Appearance settings" onClose={onClose}>
      <SheetHeader title="Appearance" onClose={onClose} />

      <div style={{ display: 'flex', gap: 10 }}>
        <ThemePreview mode="dark" active={resolvedTheme === 'dark'} onClick={() => update({ theme: 'dark' })} />
        <ThemePreview mode="light" active={resolvedTheme === 'light'} onClick={() => update({ theme: 'light' })} />
      </div>
      <Segmented<ThemeMode>
        label="Theme"
        value={a.theme}
        onChange={(theme) => update({ theme })}
        options={[
          { value: 'dark', label: 'Dark' },
          { value: 'light', label: 'Light' },
          { value: 'auto', label: 'Auto' },
        ]}
      />

      <PaletteEditor />

      <div style={{ display: 'grid', gap: 8 }}>
        <div className="row">
          <span className="label label--strong">Background motion</span>
          <span className="label">{motionLabel(a.motion)}</span>
        </div>
        <DotBar value={a.motion} height={14} step={0.01} label="Background motion" onChange={(motion) => update({ motion })} />
        <div className="row">
          <span className="label">Still</span>
          <span className="label">Slow</span>
          <span className="label">Fast</span>
        </div>
      </div>

      <div style={{ display: 'grid', gap: 8 }}>
        <div className="row">
          <span className="label label--strong">Glow strength</span>
          <span className="label">{Math.round(a.glow * 100)}%</span>
        </div>
        <DotBar value={a.glow} height={14} label="Glow strength" onChange={(glow) => update({ glow })} />
      </div>

      <div className="stack">
        <span className="label label--strong" id="accent-label">
          Accent
        </span>
        <div className="row" role="radiogroup" aria-labelledby="accent-label">
          {ACCENTS.map((c) => {
            const on = a.accent === c.color;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${c.label} accent`}
                onClick={() => update({ accent: c.color })}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '50%',
                  border: on ? '2px solid var(--text)' : c.id === 'white' ? '1px solid var(--line)' : 0,
                  background: c.color,
                }}
              />
            );
          })}
        </div>
      </div>

      <Link to="/profile" onClick={onClose} className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--line)', textDecoration: 'none' }}>
        <div>
          <div style={{ fontSize: 15 }}>Backup, import & reset</div>
          <div className="muted" style={{ fontSize: 12 }}>
            In your profile
          </div>
        </div>
        <span aria-hidden="true">→</span>
      </Link>
    </Sheet>
  );
}
