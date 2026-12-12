// Design tokens. High contrast and generous sizes: the app is used outdoors,
// one-handed, by people who may not read small text easily.
export const colors = {
  bg: '#F6F4EE',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF3F1',
  primary: '#0F766E',
  primaryDark: '#0A5A54',
  primaryTint: '#E4F2EF',
  text: '#16242C',
  textMuted: '#5C6E76',
  textFaint: '#8A9AA1',
  border: '#DDE5E3',
  accent: '#B45309',
  accentTint: '#FDF3E3',
  danger: '#B42318',
  dangerTint: '#FDECEA',
  success: '#217A56',
  successTint: '#E8F6EF',
  whatsapp: '#128C4A',
  white: '#FFFFFF',
  scrim: 'rgba(9, 30, 33, 0.55)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const font = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 21,
  xxl: 27,
  display: 33,
} as const;

export const shadow = {
  card: {
    shadowColor: '#0B2B2E',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;
