import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource/lxgw-wenkai/400.css';
import 'mathlive/fonts.css';
import 'mathlive/static.css';
import 'mathlive';
import 'katex/dist/katex.min.css';
import './styles/global.css';
import App from './app/App';
import { registerPwaServiceWorker } from './app/pwaUpdate';

// Only the web PWA registers a service worker; the Android APK bundles its
// assets and must not install a second large cache.
registerPwaServiceWorker();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
