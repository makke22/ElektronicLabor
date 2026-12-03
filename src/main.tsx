import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import './ui/global.css';
import { App } from './app/App';

const container = document.getElementById('root');
if (!container) throw new Error('#root fehlt in index.html');

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Service Worker: Updates werden automatisch übernommen (registerType: 'autoUpdate')
if ('serviceWorker' in navigator) {
  registerSW({ immediate: true });
}
