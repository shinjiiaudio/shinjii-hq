import { Navigate, Route, Routes } from 'react-router-dom';
import { Backdrop, Sidebar, TabBar, useIsDesktop } from './components/Shell';
import Hud from './screens/Hud';
import Plan from './screens/Plan';
import PlanMonth from './screens/PlanMonth';
import { Fuel, Training } from './screens/Body';
import Mind from './screens/Mind';
import Skills from './screens/Skills';
import { useUi } from './state/ui';
import { SettingsSheet } from './sheets/SettingsSheet';
import { FuelGoalSheet } from './sheets/FuelGoalSheet';
import { SessionSheet } from './sheets/SessionSheet';
import { LevelUpSheet } from './sheets/LevelUpSheet';

function Sheets() {
  const { sheet, close } = useUi();
  if (!sheet) return null;
  switch (sheet.kind) {
    case 'settings':
      return <SettingsSheet onClose={close} />;
    case 'fuelGoal':
      return <FuelGoalSheet onClose={close} />;
    case 'session':
      return <SessionSheet split={sheet.split} onClose={close} />;
    case 'levelUp':
      return <LevelUpSheet tree={sheet.tree} onClose={close} />;
  }
}

export default function App() {
  const desktop = useIsDesktop();

  const routes = (
    <Routes>
      <Route path="/" element={<Hud desktop={desktop} />} />
      <Route path="/plan" element={<Plan />} />
      <Route path="/plan/month" element={<PlanMonth />} />
      <Route path="/body" element={<Training />} />
      <Route path="/body/fuel" element={<Fuel />} />
      <Route path="/mind" element={<Mind />} />
      <Route path="/skills" element={<Skills />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );

  return (
    <>
      <Backdrop desktop={desktop} />
      <div className="app">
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
      <Sheets />
    </>
  );
}
