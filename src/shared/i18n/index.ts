import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';

import ar from '@shared/i18n/locales/ar';
import en from '@shared/i18n/locales/en';
import es from '@shared/i18n/locales/es';
import fr from '@shared/i18n/locales/fr';
import hi from '@shared/i18n/locales/hi';
import zh from '@shared/i18n/locales/zh';

export const supportedLngs = ['en', 'es', 'fr', 'hi', 'zh', 'ar'] as const;

export type SupportedLanguage = (typeof supportedLngs)[number];

const resources = {
  en: { translation: en },
  es: { translation: es },
  fr: { translation: fr },
  hi: { translation: hi },
  zh: { translation: zh },
  ar: { translation: ar },
} as const;

function detectLanguage(): SupportedLanguage {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const RNLocalize = require('react-native-localize') as typeof import('react-native-localize');
    const locales = RNLocalize.getLocales();
    const code = locales[0]?.languageCode;

    if (code && supportedLngs.includes(code as SupportedLanguage)) {
      return code as SupportedLanguage;
    }
  } catch {
    // react-native-localize unavailable
  }

  return 'en';
}

const languageDetector = {
  type: 'languageDetector' as const,
  async: false,
  detect: () => detectLanguage(),
  init: () => undefined,
  cacheUserLanguage: () => undefined,
};

void i18n
  .use(languageDetector)
  .use(initReactI18next)
  .init({
    resources,
    supportedLngs: [...supportedLngs],
    fallbackLng: 'en',
    compatibilityJSON: 'v4',
    interpolation: {
      escapeValue: false,
    },
  });

export default i18n;

export function useT() {
  return useTranslation();
}
