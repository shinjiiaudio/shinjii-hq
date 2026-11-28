import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Backdrop, Sidebar, TabBar, useIsDesktop } from './components/Shell';
import Hud from './screens/Hud';
import Plan from './screens/Plan';
import Calendar from './screens/Calendar';
import Profile from './screens/Profile';
import { Fuel, Session, Training } from './screens/Body';
import Mind from './screens/Mind';
import Skills from './screens/Skills';
import { useGame } from './state/game';
import { useUi } from './state/ui';
import { SettingsSheet } from './sheets/SettingsSheet';
import { FuelGoalSheet } from './sheets/FuelGoalSheet';
import { SessionSheet } from './sheets/SessionSheet';
import { LevelUpSheet } from './sheets/LevelUpSheet';

function Sheets({ inSession }: { inSession: boolean }) {
  const { sheet, close } = useUi();
  const { pendingLevelUps, ackLevelUp } = useGame();
  switch (sheet?.kind) {
    case 'settings':
      return <SettingsSheet onClose={close} />;
    case 'fuelGoal':
      return <FuelGoalSheet onClose={close} />;
    case 'session':
      return <SessionSheet onClose={close} />;
  }
  // Level-ups queue up and show once nothing else is open.
  if (pendingLevelUps.length && !inSession) return <LevelUpSheet key={pendingLevelUps[0]} tree={pendingLevelUps[0]} onClose={ackLevelUp} />;
  return null;
}

export default function App() {
  const desktop = useIsDesktop();
  const inSession = useLocation().pathname === '/body/session';

  const routes = (
    <Routes>
      <Route path="/" element={<Hud desktop={desktop} />} />
      <Route path="/plan" element={<Plan />} />
      <Route path="/plan/calendar" element={<Calendar />} />
      <Route path="/plan/month" element={<Navigate to="/plan/calendar" replace />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/body" element={<Training />} />
      <Route path="/body/fuel" element={<Fuel />} />
      <Route path="/body/session" element={<Training />} />
      <Route path="/mind" element={<Mind />} />
      <Route path="/skills" element={<Skills />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  return (
    <>
      <Backdrop />
      <div className="app" aria-hidden={inSession || undefined}>
        {desktop ? (
          <div className="desktop">
            <Sidebar />
            <main className="desktop__main">{routes}</main>
          </div>
        ) : (
          <>
            <main>{routes}</main>
            <TabBar />
          </>
        )}
      </div>
      {inSession && <Session />}
      <Sheets inSession={inSession} />
    </>
  );
}
