// App-wide state read from the settings table on start. Screens never read
// settings directly, so one source of truth keeps language and defaults in sync.
import { create } from 'zustand';
import { getAllSettings, setSettings, SETTING_KEYS } from '@/db/settings';
import { changeAppLanguage, isSupportedLanguage } from '@/i18n';

export interface AppValues {
  language: string;
  onboarded: boolean;
  vendorName: string;
  defaultQtyMl: number;
  defaultRatePaise: number;
  pinEnabled: boolean;
  pinHash: string;
  reminderEnabled: boolean;
  reminderHour: number;
}

interface AppState extends AppValues {
  ready: boolean;
  locked: boolean;
  load: () => Promise<void>;
  updateSettings: (entries: Record<string, string>) => Promise<void>;
  completeOnboarding: (language: string) => Promise<void>;
  lock: () => void;
  unlock: () => void;
}

function parseValues(raw: Record<string, string>): AppValues {
  const language = isSupportedLanguage(raw[SETTING_KEYS.language])
    ? (raw[SETTING_KEYS.language] as string)
    : 'gu';
  return {
    language,
    onboarded: raw[SETTING_KEYS.onboarded] === '1',
    vendorName: raw[SETTING_KEYS.vendorName] ?? '',
    defaultQtyMl: Number(raw[SETTING_KEYS.defaultQtyMl]) || 1000,
    defaultRatePaise: Number(raw[SETTING_KEYS.defaultRatePaise]) || 6000,
    pinEnabled: raw[SETTING_KEYS.pinEnabled] === '1',
    pinHash: raw[SETTING_KEYS.pinHash] ?? '',
    reminderEnabled: raw[SETTING_KEYS.reminderEnabled] === '1',
    reminderHour: Number(raw[SETTING_KEYS.reminderHour] ?? 6),
  };
}

export const useApp = create<AppState>((set, get) => ({
  ready: false,
  locked: false,
  ...parseValues({}),

  /** Called once from the root layout. Safe to call again (e.g. after a reset). */
  load: async () => {
    try {
      const raw = await getAllSettings();
      const values = parseValues(raw);
      await changeAppLanguage(values.language);
      set({ ...values, ready: true, locked: values.pinEnabled });
    } catch (error) {
      // Never trap the user on a blank screen because of a settings read failure.
      set({ ready: true });
      throw error;
    }
  },

  /** Persist a partial settings change, then mirror it in state. */
  updateSettings: async (entries) => {
    await setSettings(entries);
    const raw = await getAllSettings();
    const values = parseValues(raw);
    if (entries[SETTING_KEYS.language]) {
      await changeAppLanguage(values.language);
    }
    set(values);
  },

  completeOnboarding: async (language) => {
    await get().updateSettings({
      [SETTING_KEYS.language]: language,
      [SETTING_KEYS.onboarded]: '1',
    });
  },

  lock: () => set({ locked: true }),
  unlock: () => set({ locked: false }),
}));
