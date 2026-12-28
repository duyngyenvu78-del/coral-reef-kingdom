import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { getSave, updateSave } from '../storage.ts';
import { detectLocale, matchNavigator } from './detectLocale.ts';
import en, { type Key, type Messages } from './locales/en.ts';
import { loadMessages } from './locales/index.ts';
import type { Locale } from './types.ts';

interface I18n {
  ready: boolean;
  locale: Locale;
  mode: 'auto' | 'manual';
  country: string;
  t: (key: Key, vars?: Record<string, string | number>) => string;
  choose: (locale: Locale) => void;
  chooseAuto: () => void;
}

const Ctx = createContext<I18n | null>(null);

const languages = () => (navigator.languages?.length ? navigator.languages : [navigator.language]);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState(() => {
    const s = getSave();
    return {
      ready: false,
      locale: s.manualLocale ?? matchNavigator(languages()) ?? ('en' as Locale),
      messages: en as Messages,
      mode: s.localeMode,
      country: s.detectedCountry,
    };
  });
  const request = useRef(0);

  const run = useCallback(async (mode: 'auto' | 'manual', search: string) => {
    const id = ++request.current;
    const found = await detectLocale({ mode, manualLocale: getSave().manualLocale, search, languages: languages() });
    if (id !== request.current) return;
    // Tham số URL chỉ để thử: không ghi vào localStorage.
    if (found.country && !found.simulated) updateSave({ detectedCountry: found.country });
    const messages = await loadMessages(found.locale);
    if (id !== request.current) return;
    setState({ ready: true, locale: found.locale, messages, mode, country: found.country || getSave().detectedCountry });
  }, []);

  useEffect(() => {
    void run(getSave().localeMode, window.location.search);
  }, [run]);

  const { messages } = state;

  useEffect(() => {
    if (!state.ready) return;
    document.documentElement.lang = state.locale;
    document.title = messages['app.title'];
  }, [state.ready, state.locale, messages]);

  const value = useMemo<I18n>(
    () => ({
      ready: state.ready,
      locale: state.locale,
      mode: state.mode,
      country: state.country,
      t: (key, vars) => {
        const text = messages[key] ?? en[key];
        return vars ? text.replace(/\{(\w+)\}/g, (m, name: string) => String(vars[name] ?? m)) : text;
      },
      choose: (locale) => {
        const id = ++request.current;
        updateSave({ localeMode: 'manual', manualLocale: locale });
        setState((s) => ({ ...s, mode: 'manual' }));
        void loadMessages(locale).then((messages) => {
          if (id === request.current) setState((s) => ({ ...s, ready: true, locale, messages }));
        });
      },
      chooseAuto: () => {
        updateSave({ localeMode: 'auto', manualLocale: null });
        setState((s) => ({ ...s, mode: 'auto' }));
        const q = new URLSearchParams(window.location.search);
        q.delete('lang');
        void run('auto', q.toString());
      },
    }),
    [state, messages, run],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n outside I18nProvider');
  return ctx;
}
