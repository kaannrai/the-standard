import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { applyTheme } from './design/theme';
import { getSnapshot } from './state/store';
import './styles.css';

applyTheme(getSnapshot().data.preferences.theme);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Offline support after the first successful load. Updates apply quietly on the next visit.
if (import.meta.env.PROD) registerSW({ immediate: true });
