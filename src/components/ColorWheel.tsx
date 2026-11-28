import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { hexToHsv } from '../lib/color';

/**
 * Hue/saturation wheel with one draggable handle per colour.
 * Hue runs clockwise from the top; saturation grows from the centre.
 */
export function ColorWheel({
  colors,
  selected,
  linked,
  onSelect,
  onPick,
  size = 220,
}: {
  colors: string[];
  selected: number;
  linked: boolean; // harmony mode: draw spokes, handles move together
  onSelect: (i: number) => void;
  onPick: (i: number, hs: { h: number; s: number }) => void;
  size?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef<number | null>(null);
  const pts = colors.map((c) => hexToHsv(c));

  const hsAt = (e: PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    return { h: ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360, s: Math.min(1, Math.hypot(dx, dy) / (r.width / 2)) };
  };

  const handleXY = (p: { h: number; s: number }) => {
    const a = (p.h * Math.PI) / 180;
    return { x: 50 + Math.sin(a) * p.s * 50, y: 50 - Math.cos(a) * p.s * 50 };
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current!.getBoundingClientRect();
    // Grab the nearest handle if the press is on/near one, else move the selected one.
    let idx = selected;
    let best = 28;
    pts.forEach((p, i) => {
      const { x, y } = handleXY(p);
      const d = Math.hypot(e.clientX - (r.left + (x / 100) * r.width), e.clientY - (r.top + (y / 100) * r.height));
      if (d < best) {
        best = d;
        idx = i;
      }
    });
    dragging.current = idx;
    onSelect(idx);
    ref.current!.setPointerCapture(e.pointerId);
    onPick(idx, hsAt(e));
  };

  const onKey = (i: number) => (e: KeyboardEvent) => {
    const p = pts[i];
    const step = e.shiftKey ? 15 : 5;
    const map: Record<string, { h: number; s: number }> = {
      ArrowLeft: { h: (p.h - step + 360) % 360, s: p.s },
      ArrowRight: { h: (p.h + step) % 360, s: p.s },
      ArrowUp: { h: p.h, s: Math.min(1, p.s + 0.05) },
      ArrowDown: { h: p.h, s: Math.max(0, p.s - 0.05) },
    };
    if (map[e.key]) {
      e.preventDefault();
      onPick(i, map[e.key]);
    }
  };

  return (
    <div
      ref={ref}
      onPointerDown={onDown}
      onPointerMove={(e) => dragging.current !== null && onPick(dragging.current, hsAt(e))}
      onPointerUp={() => (dragging.current = null)}
      onPointerCancel={() => (dragging.current = null)}
      style={{
        position: 'relative',
        width: size,
        height: size,
        borderRadius: '50%',
        touchAction: 'none',
        cursor: 'crosshair',
        background: 'radial-gradient(circle closest-side, #fff, rgba(255,255,255,0)), conic-gradient(red, yellow, lime, cyan, blue, magenta, red)',
        boxShadow: '0 0 0 1px var(--line), 0 18px 40px rgba(0,0,0,.35)',
      }}
    >
      {linked && (
        <svg viewBox="0 0 100 100" aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {pts.map((p, i) => {
            const { x, y } = handleXY(p);
            return <line key={i} x1="50" y1="50" x2={x} y2={y} stroke="rgba(0,0,0,.45)" strokeWidth="0.6" />;
          })}
        </svg>
      )}
      {pts.map((p, i) => {
        const { x, y } = handleXY(p);
        const on = i === selected;
        return (
          <button
            key={i}
            type="button"
            aria-label={`Colour ${i + 1}: ${colors[i]}. Arrow keys change hue and saturation`}
            aria-pressed={on}
            onKeyDown={onKey(i)}
            onClick={() => onSelect(i)}
            style={{
              position: 'absolute',
              left: `${x}%`,
              top: `${y}%`,
              width: on ? 28 : 22,
              height: on ? 28 : 22,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              padding: 0,
              border: `${on ? 3 : 2}px solid #fff`,
              background: colors[i],
              boxShadow: '0 2px 8px rgba(0,0,0,.45)',
              cursor: 'grab',
            }}
          />
        );
      })}
    </div>
  );
}
