import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import en from './en';
import gu from './gu';
import hi from './hi';
import { readyLanguages } from './languages';

// When adding a language: create xx.ts (copy en.ts), add it to `resources`
// below, then set ready: true in languages.ts after native-speaker review.

export const SUPPORTED_CODES = readyLanguages().map((l) => l.code);

const deviceLang = getLocales()[0]?.languageCode ?? null;
const initial = deviceLang && SUPPORTED_CODES.includes(deviceLang) ? deviceLang : 'gu';

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    gu: { translation: gu },
    hi: { translation: hi },
  },
  lng: initial, // overridden by the saved choice from the settings table on start
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
  returnNull: false,
});

export function isSupportedLanguage(code: string | null | undefined): code is string {
  return !!code && SUPPORTED_CODES.includes(code);
}

export async function changeAppLanguage(code: string): Promise<void> {
  if (!isSupportedLanguage(code)) return;
  await i18n.changeLanguage(code);
}

export default i18n;
