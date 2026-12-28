import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource/lxgw-wenkai/400.css';
import 'mathlive/fonts.css';
import 'mathlive/static.css';
import 'mathlive';
import 'katex/dist/katex.min.css';
import './styles/global.css';
import { Capacitor } from '@capacitor/core';
import App from './app/App';

// Android loads its assets from the APK, so it must not install a second
// multi-hundred-megabyte service-worker cache. Only the web PWA registers one.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !Capacitor.isNativePlatform()) {
  window.addEventListener('load', () => {
    const swUrl = new URL('sw.js', document.baseURI).toString();
    const scope = new URL('./', document.baseURI).toString();
    void navigator.serviceWorker.register(swUrl, { scope }).catch(() => undefined);
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
