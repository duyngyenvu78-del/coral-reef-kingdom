import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/baloo-2';
import { App } from './App.tsx';
import { I18nProvider } from './i18n/I18nProvider.tsx';
import { listenBack } from './ui/back.ts';
import './index.css';

listenBack();

// iOS Safari bỏ qua user-scalable=no; Android hiện menu khi giữ lâu.
for (const type of ['gesturestart', 'contextmenu']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </StrictMode>,
);
