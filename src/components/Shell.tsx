import { useEffect, useState, type ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { BACKGROUNDS, useAppearance } from '../state/appearance';
import { useGame } from '../state/game';
import { useUi } from '../state/ui';
import { TREES, xpIntoLevel, XP_PER_LEVEL } from '../lib/skills';
import { BodyIcon, HudIcon, MindIcon, PlanIcon, SettingsIcon, SkillsIcon } from './Icons';
import { Glass, Logo, XpBar } from './primitives';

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

/** Blurred colour blobs behind everything. */
export function Backdrop({ desktop }: { desktop: boolean }) {
  const { appearance } = useAppearance();
  const [a, b, c] = BACKGROUNDS[appearance.background].blobs;
  const blob = (core: string, edge: string) => `radial-gradient(circle, ${core} 0%, ${edge} 45%, transparent 70%)`;
  return (
    <div className="backdrop" aria-hidden="true">
      {desktop ? (
        <>
          <div className="backdrop__blob" style={{ width: 900, height: 700, right: -260, top: -300, background: blob(...a), filter: 'blur(30px)' }} />
          <div className="backdrop__blob" style={{ width: 700, height: 700, left: -300, bottom: -340, background: blob(...b), filter: 'blur(30px)', opacity: 0.8 }} />
        </>
      ) : (
        <>
          <div className="backdrop__blob" style={{ width: 420, height: 420, right: -180, top: -140, background: blob(...a), filter: 'blur(20px)', opacity: 0.9 }} />
          <div className="backdrop__blob" style={{ width: 380, height: 380, left: -200, top: 360, background: blob(...b), filter: 'blur(24px)', opacity: 0.7 }} />
          <div
            className="backdrop__blob"
            style={{ width: 300, height: 300, right: -140, bottom: -80, background: `radial-gradient(circle, ${c[0]} 0%, ${c[1]} 50%, transparent 72%)`, filter: 'blur(30px)', opacity: 0.55 }}
          />
        </>
      )}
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

export function Sidebar() {
  const game = useGame();
  const order = ['body', 'mind', 'grit'] as const;
  return (
    <aside className="sidebar">
      <div className="row">
        <Logo />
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

export function TopBar({ right }: { right?: ReactNode }) {
  return (
    <div className="topbar">
      <Logo />
      {right && <span className="topbar__right">{right}</span>}
    </div>
  );
}
