// Language rollout plan for pan-India. Only languages with `ready: true`
// are shown in the picker. Flip a flag once a native speaker has reviewed the file.
export interface AppLanguage {
  code: string;       // ISO 639-1
  nativeName: string; // shown in the language picker
  ready: boolean;
}

export const LANGUAGES: AppLanguage[] = [
  // Phase 1 (launch)
  { code: 'hi', nativeName: 'हिन्दी', ready: true },
  { code: 'en', nativeName: 'English', ready: true },
  { code: 'gu', nativeName: 'ગુજરાતી', ready: true },
  // Phase 2
  { code: 'mr', nativeName: 'मराठी', ready: false },
  { code: 'pa', nativeName: 'ਪੰਜਾਬੀ', ready: false },
  { code: 'bn', nativeName: 'বাংলা', ready: false },
  // Phase 3
  { code: 'ta', nativeName: 'தமிழ்', ready: false },
  { code: 'te', nativeName: 'తెలుగు', ready: false },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', ready: false },
  { code: 'ml', nativeName: 'മലയാളം', ready: false },
];

export const readyLanguages = () => LANGUAGES.filter((l) => l.ready);
