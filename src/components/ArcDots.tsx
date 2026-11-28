/** Dashed arcs with progress dots (Day progress / Fuel hero art). */
export function ArcDots({ progress }: { progress: number }) {
  const pts = [
    [40, 44],
    [140, 24],
    [230, 40],
    [285, 70],
  ];
  return (
    <svg viewBox="0 0 300 80" style={{ display: 'block', width: '100%', height: 'auto' }} aria-hidden="true">
      <g fill="none" stroke="rgba(255,255,255,.35)" strokeWidth="1" strokeDasharray="1 4">
        <path d="M10 78a60 60 0 0 1 120 0" />
        <path d="M80 78a60 60 0 0 1 120 0" />
        <path d="M150 78a60 60 0 0 1 120 0" />
      </g>
      <g fill="#fff">
        {pts.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="3" opacity={progress >= i / pts.length ? 1 : 0.35} />
        ))}
      </g>
    </svg>
  );
}
