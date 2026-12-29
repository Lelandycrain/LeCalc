import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/noto-sans-sc';
import '@fontsource/lxgw-wenkai/400.css';
import 'mathlive/fonts.css';
import 'mathlive/static.css';
import 'mathlive';
import 'katex/dist/katex.min.css';
import './styles/global.css';
import './styles/smart.css';
import './styles/cloud-ai.css';
import './styles/programmer.css';
import App from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
