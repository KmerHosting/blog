'use client';

import { createContext, useContext } from 'react';
import { SOURCE, type Locale } from '@/lib/i18n';
import type { Messages } from '@/lib/messages';
import en from '@/messages/en.json';

type I18n = { locale: Locale; t: Messages };
const I18nContext = createContext<I18n>({ locale: SOURCE, t: en });

/** Gives client components the language of the page and its interface words (only that language is sent). */
export function I18nProvider({ locale, t, children }: I18n & { children: React.ReactNode }) {
  return <I18nContext.Provider value={{ locale, t }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
