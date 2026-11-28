import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import { AppearanceProvider } from './state/appearance';
import { GameProvider } from './state/game';
import { UiProvider } from './state/ui';
import './styles/tokens.css';
import './styles/global.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, "")}>
      <AppearanceProvider>
        <GameProvider>
          <UiProvider>
            <App />
          </UiProvider>
        </GameProvider>
      </AppearanceProvider>
    </BrowserRouter>
  </StrictMode>,
);
