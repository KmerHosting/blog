import { Translate } from '@carbon/icons-react';
import { LOCALE_INFO, type Locale } from '@/lib/i18n';

/** Square flag of a language (flag-icons, 1x1 set), as in the language menu of kmerhosting.com. */
export default function LanguageFlag({ locale, className = '' }: { locale: Locale; className?: string }) {
  const flag = LOCALE_INFO[locale]?.flag;
  return flag
    ? <span className={`fi fis fi-${flag} kh-language-flag ${className}`.trim()} aria-hidden="true" />
    : <Translate size={20} aria-hidden="true" />;
}
