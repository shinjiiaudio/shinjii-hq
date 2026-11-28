import { DotBar, Segmented, Switch } from '../components/primitives';
import { Sheet, SheetHeader } from '../components/Sheet';
import { ACCENTS, BACKGROUNDS, motionLabel, useAppearance, type BackgroundId, type ThemeMode } from '../state/appearance';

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

      <div className="stack">
        <span className="label label--strong" id="bg-label">
          Background
        </span>
        <div className="row" role="radiogroup" aria-labelledby="bg-label" style={{ gap: 4 }}>
          {(Object.keys(BACKGROUNDS) as BackgroundId[]).map((id) => {
            const bg = BACKGROUNDS[id];
            const on = a.background === id;
            return (
              <div key={id} style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={`${bg.label} background`}
                  onClick={() => update({ background: id })}
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    border: on ? '2px solid var(--text)' : '1px solid var(--line)',
                    background: `radial-gradient(circle at 30% 30%, ${bg.swatch[0]}, ${bg.swatch[1]} 70%)`,
                    boxShadow: on ? `0 0 0 3px rgba(255,255,255,.18), 0 0 calc(22px * var(--glow)) ${bg.swatch[0]}` : 'none',
                  }}
                />
                <span style={{ fontSize: 11, color: on ? 'var(--text)' : 'var(--muted)' }}>{bg.label}</span>
              </div>
            );
          })}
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

      <div style={{ display: 'grid', gap: 8 }}>
        <div className="row">
          <span className="label label--strong">Background motion</span>
          <span className="label">{motionLabel(a.motion)}</span>
        </div>
        <DotBar value={a.motion} height={14} step={0.5} label="Background motion" onChange={(motion) => update({ motion })} />
        <div className="row">
          <span className="label">Still</span>
          <span className="label">Slow</span>
          <span className="label">Fast</span>
        </div>
      </div>

      <div className="row" style={{ padding: '12px 0', borderTop: '1px solid var(--line)' }}>
        <div>
          <div style={{ fontSize: 15 }}>Frosted glass</div>
          <div className="muted" style={{ fontSize: 12 }}>
            Blur behind cards
          </div>
        </div>
        <Switch checked={a.frosted} onChange={(frosted) => update({ frosted })} label="Frosted glass" />
      </div>
    </Sheet>
  );
}
