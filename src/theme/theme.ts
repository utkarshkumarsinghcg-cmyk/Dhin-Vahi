// Design tokens. Inspired by Swiss/minimal layout rules: one strong accent,
// generous space, clear type hierarchy, no decoration for its own sake.
//
// The palette is deliberately warm paper + deep teal rather than the blue that
// generic dashboards use: this app is used outdoors, by milk vendors, and the
// number on screen is money. Warm background keeps glare down in sunlight,
// teal carries trust and stays readable at 4.5:1 or better on white.
export const colors = {
  bg: '#F7F5EF',
  surface: '#FFFFFF',
  surfaceMuted: '#EDF2EF',
  surfaceSunken: '#E7EDEA',
  primary: '#0B6B63',
  primaryDark: '#074C46',
  primaryTint: '#E2F1EE',
  primaryRing: '#8FC8C0',
  text: '#132226',
  textMuted: '#4E6168',
  // Decorative icons and placeholders only. Body/label text uses textMuted.
  textFaint: '#7C8E94',
  border: '#DCE4E1',
  borderStrong: '#C6D2CE',
  accent: '#B45309',
  accentTint: '#FCEFDD',
  danger: '#B42318',
  dangerTint: '#FBEAE8',
  success: '#1B7A55',
  successTint: '#E6F4EC',
  whatsapp: '#0E7A40',
  white: '#FFFFFF',
  scrim: 'rgba(9, 30, 33, 0.55)',
  onHeroMuted: 'rgba(255,255,255,0.78)',
  heroWash: 'rgba(255,255,255,0.10)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 44,
} as const;

export const radius = {
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const font = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 34,
  hero: 42,
} as const;

export const layout = {
  /** Horizontal page padding. Wider than a typical app: it keeps lines short. */
  screenPad: 20,
  maxContent: 560,
} as const;

export const shadow = {
  card: {
    shadowColor: '#0B2B2E',
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0B2B2E',
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 5,
  },
  primary: {
    shadowColor: '#0B6B63',
    shadowOpacity: 0.22,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
} as const;
