'use client';

import { GlobalTheme } from '@carbon/react';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useMemo } from 'react';

type CarbonTheme = 'white' | 'g100';
type ThemeContextValue = { theme: CarbonTheme; toggleTheme: () => void };

const ThemeContext = createContext<ThemeContextValue>({ theme: 'white', toggleTheme: () => undefined });

export function CarbonExperienceProvider({ children }: { children: React.ReactNode }) {
  const value = useMemo<ThemeContextValue>(() => ({ theme: 'white', toggleTheme: () => undefined }), []);

  return <ThemeContext.Provider value={value}><GlobalTheme theme={value.theme}>{children}</GlobalTheme></ThemeContext.Provider>;
}

export function useCarbonTheme() {
  return useContext(ThemeContext);
}

export function CarbonRouteMotion({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return <div className="blog-route-motion" key={pathname}>{children}</div>;
}
