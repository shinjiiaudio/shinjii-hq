import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAppearance } from '../state/appearance';
import { useGame } from '../state/game';
import { useUi } from '../state/ui';
import { shade, shift } from '../lib/color';
import { TREES, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { BodyIcon, HudIcon, MindIcon, PlanIcon, SettingsIcon, SkillsIcon } from './Icons';
import { Glass, XpBar } from './primitives';

export const SECTIONS = [
  { to: '/', label: 'HUD', Icon: HudIcon, end: true },
  { to: '/plan', label: 'Plan', Icon: PlanIcon },
  { to: '/body', label: 'Body', Icon: BodyIcon },
  { to: '/mind', label: 'Mind', Icon: MindIcon },
  { to: '/skills', label: 'Skills', Icon: SkillsIcon },
];

export function useIsDesktop(minWidth = 1024) {
  const query = `(min-width: ${minWidth}px)`;
  const [match, setMatch] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const fn = (e: MediaQueryListEvent) => setMatch(e.matches);
    mq.addEventListener('change', fn);
    return () => mq.removeEventListener('change', fn);
  }, [query]);
  return match;
}

/** Where each blob starts (it then orbits across the screen). */
const ANCHORS = [
  { left: '35%', top: '-25%' },
  { left: '-30%', top: '30%' },
  { left: '30%', top: '55%' },
  { left: '-20%', top: '-20%' },
];

/**
 * Large blurred colour blobs from the chosen palette. They orbit on
 * crossing paths and blend (screen) where they overlap.
 */
export function Backdrop() {
  const { appearance } = useAppearance();
  const p = appearance.palette;
  // One colour still gets movement: three tones of it.
  const colors = p.length === 1 ? [p[0], shift(p[0], 24, -0.1), shift(p[0], -24, 0.05)] : p;
  return (
    <div className="backdrop" aria-hidden="true">
      {colors.map((c, i) => (
        <div
          key={i}
          className={`backdrop__blob backdrop__blob--${i + 1}`}
          style={{ ...ANCHORS[i], background: `radial-gradient(circle, ${c} 0%, ${shade(c, 0.55)} 38%, transparent 66%)` }}
        />
      ))}
    </div>
  );
}

export function TabBar() {
  return (
    <nav aria-label="Sections" className="tabbar glass">
      {SECTIONS.map(({ to, label, Icon, end }) => (
        <NavLink key={to} to={to} end={end}>
          <Icon />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}

export function SettingsButton() {
  const { open } = useUi();
  return (
    <button type="button" aria-label="Appearance settings" className="icon-btn icon-btn--sm glass" onClick={() => open({ kind: 'settings' })}>
      <SettingsIcon />
    </button>
  );
}

export function Avatar({ size = 34 }: { size?: number }) {
  const { profile } = useGame();
  const initials = profile.name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return profile.photo ? (
    <img src={profile.photo} alt="" width={size} height={size} style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', flex: 'none' }} />
  ) : (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, borderRadius: '50%', display: 'grid', placeItems: 'center', flex: 'none', background: 'var(--solid)', color: 'var(--on-solid)', fontFamily: 'var(--font-display)', fontWeight: 900, fontSize: size * 0.38 }}
    >
      {initials || 'HQ'}
    </span>
  );
}

/** Avatar + level, links to the profile. */
export function ProfilePill() {
  const { overallLevel, profile } = useGame();
  return (
    <Link to="/profile" className="level-pill glass" style={{ textDecoration: 'none', color: 'var(--text)', paddingLeft: 4, paddingRight: 12 }} aria-label={`Profile · level ${overallLevel}`}>
      <Avatar size={26} />
      <span style={{ maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile.name || 'Profile'}</span>
      <span className="label" style={{ color: 'var(--text)' }}>
        LV {overallLevel}
      </span>
    </Link>
  );
}

export function Sidebar() {
  const game = useGame();
  const order = ['body', 'mind', 'grit'] as const;
  return (
    <aside className="sidebar">
      <div className="row">
        <ProfilePill />
        <SettingsButton />
      </div>
      <nav aria-label="Sections" className="sidenav glass">
        {SECTIONS.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end}>
            <Icon />
            {label}
          </NavLink>
        ))}
      </nav>
      <Glass radius={24}>
        <div className="stack">
          {order.map((t) => (
            <XpBar key={t} name={TREES[t].name} color={TREES[t].color} current={xpIntoLevel(game.xp[t])} max={XP_PER_LEVEL} />
          ))}
        </div>
      </Glass>
    </aside>
  );
}

export function TopBar({ left, right }: { left?: ReactNode; right?: ReactNode }) {
  return (
    <div className="topbar">
      <span className="topbar__left">{left}</span>
      {right && <span className="topbar__right">{right}</span>}
    </div>
  );
}
