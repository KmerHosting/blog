'use client';

import { GlobalTheme } from '@carbon/react';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import { installScrollEffects, revealPage } from '@/lib/scroll-effects';

type CarbonTheme = 'white' | 'g100';
type ThemeContextValue = { theme: CarbonTheme; toggleTheme: () => void };

// Same key, event and default (dark) as kmerhosting.com. The inline script in app/layout.tsx
// reads the same key before the first paint.
const STORAGE_KEY = 'kmerhosting-website-theme';
const THEME_EVENT = 'kmerhosting-website-theme-change';

function currentTheme(): CarbonTheme {
  let saved: string | null = null;
  try { saved = window.localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked */ }
  return saved === 'white' || saved === 'g10' ? 'white' : 'g100';
}

function subscribe(onChange: () => void) {
  const onStorage = (event: StorageEvent) => { if (event.key === STORAGE_KEY) onChange(); };
  window.addEventListener('storage', onStorage);
  window.addEventListener(THEME_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(THEME_EVENT, onChange);
  };
}

function toggleTheme() {
  try { window.localStorage.setItem(STORAGE_KEY, currentTheme() === 'g100' ? 'white' : 'g100'); } catch { /* storage blocked */ }
  document.documentElement.dataset.carbonTheme = currentTheme();
  window.dispatchEvent(new Event(THEME_EVENT));
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'g100', toggleTheme });

export function CarbonExperienceProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore<CarbonTheme>(subscribe, currentTheme, () => 'g100');
  const value = useMemo<ThemeContextValue>(() => ({ theme, toggleTheme }), [theme]);

  // currentTheme(), not theme: during hydration theme is still the server value.
  useEffect(() => { document.documentElement.dataset.carbonTheme = currentTheme(); }, [theme]);
  useEffect(() => { installScrollEffects(); }, []);

  return <ThemeContext.Provider value={value}><GlobalTheme theme={theme}>{children}</GlobalTheme></ThemeContext.Provider>;
}

export function useCarbonTheme() {
  return useContext(ThemeContext);
}

export function CarbonRouteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  useEffect(() => {
    const timer = window.setTimeout(revealPage, 60);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  return <div className="carbon-motion-page" key={pathname}>{children}</div>;
}
