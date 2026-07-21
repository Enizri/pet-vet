// Design tokens extracted from the petVet prototype.
import { createContext, useContext } from 'react';
import { I18nManager } from 'react-native';

// CLIENT palette: coral/peach over deep plum on pink-cream. Key names kept
// from the original cream/forest design (forest = primary, gold = accent) so
// the ~260 existing references don't churn; the vet side keeps the old values
// via vetTheme below.
export const colors = {
  bg: '#FDF4EF', // app background (pink-cream warm white)
  card: '#FFF9F5', // card surface
  cardAlt: '#FBE7DD', // icon chip background (peach)
  field: '#FBEFE9', // inset field

  promoBg: '#FBE3D7', // warm callout card (reminders promo)
  promoInk: '#8C4A38', // text on the promo card

  forest: '#DE5B41', // primary: confident coral (nav + primary CTAs)
  ink: '#3D2237', // headings / dark text (deep plum)
  cream: '#FFF3EC', // text on primary

  gold: '#E58B62', // accent: peach
  goldDeep: '#C96F49',
  tan: '#E8A17B',
  sand: '#F4C8AC',

  border: '#F5DFD4',
  borderAlt: '#F3DCD0',
  borderSoft: '#EFD2C3',

  muted: '#9A7168',
  muted2: '#AB847B',
  placeholder: '#BC9A90',

  pillScheduledBg: '#FBE4D4',
  pillScheduledFg: '#A15B36',
  pillDoneBg: '#F0E2EC',
  pillDoneFg: '#7A4468',

  danger: '#B33A28',
} as const;

// Loaded by useFonts in the root layout (see _layout.tsx).
type FontSet = {
  serif: string;
  serifMed: string;
  serifItalic: string;
  sans: string;
  sansMed: string;
  sansBold: string;
};
const latinFonts: FontSet = {
  serif: 'CormorantGaramond_600SemiBold',
  serifMed: 'CormorantGaramond_500Medium',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  sans: 'Mulish_400Regular',
  sansMed: 'Mulish_600SemiBold',
  sansBold: 'Mulish_700Bold',
};

// Cormorant/Mulish have no Hebrew glyphs — Hebrew would render as system
// fallback. Heebo (loaded alongside in _layout.tsx) covers Hebrew. It's a sans,
// so serif slots map to Heebo weights too (no Hebrew serif in the design).
const hebrewFonts: FontSet = {
  serif: 'Heebo_600SemiBold',
  serifMed: 'Heebo_500Medium',
  serifItalic: 'Heebo_500Medium',
  sans: 'Heebo_400Regular',
  sansMed: 'Heebo_600SemiBold',
  sansBold: 'Heebo_700Bold',
};

// Font family is chosen off I18nManager.isRTL — a synchronous flag the native
// side persists across JS reloads, and language switching forces a reload (see
// lib/i18n). So every `import { fonts }` picks the right script with no
// per-component changes. ponytail: he==RTL 1:1; if a LTR Hebrew or RTL Latin
// case ever appears, thread lang through instead.
export const fonts = I18nManager.isRTL ? hebrewFonts : latinFonts;

export const radius = {
  sm: 12,
  md: 14,
  lg: 16,
  xl: 18,
  xxl: 22,
  pill: 30,
} as const;

// Shared washes — auth + client tabs. Keep stops in sync with AuthScreenLayout.
export const gradients = {
  wash: [colors.bg, colors.promoBg, colors.borderSoft] as const,
  washLocations: [0, 0.55, 1] as const,
  // Warm dawn fog at the top of auth screens.
  skyFog: ['#FAD9C6', '#FCEDE2', 'rgba(253,244,239,0)'] as const,
  skyFogLocations: [0, 0.5, 1] as const,
  // Editorial photo hero: transparent → soft plum-dark for title legibility.
  scrim: ['transparent', 'rgba(43,24,38,0.55)'] as const,
  scrimLocations: [0.35, 1] as const,
} as const;

// Frosted cards over the wash. GlassView uses tint/border on iOS 26+;
// fallbackBg covers Android / older iOS where liquid glass is unavailable.
export const glass = {
  tint: 'rgba(255,250,246,0.55)',
  border: 'rgba(245,223,212,0.65)',
  fallbackBg: 'rgba(255,250,246,0.85)',
} as const;

// 4pt spacing scale
export const sp = (n: number) => n * 4;

// --- Role theming -----------------------------------------------------------
// The default exports above are the CLIENT look. The vet side keeps the
// original cream/forest/gold palette, delivered via ThemeProvider in
// (vet)/_layout.tsx. Shared ui/ primitives read useTheme(); client-only files
// keep the static imports.

// Widened shapes: the exported client tokens are `as const` (literal types),
// so vet values need string/number-typed mirrors of the same keys.
type ThemeColors = Record<keyof typeof colors, string>;
type ThemeGradients = {
  wash: readonly [string, string, string];
  washLocations: readonly [number, number, number];
  skyFog: readonly [string, string, string];
  skyFogLocations: readonly [number, number, number];
  scrim: readonly [string, string];
  scrimLocations: readonly [number, number];
};
type ThemeGlass = Record<keyof typeof glass, string>;
export type Theme = {
  colors: ThemeColors;
  gradients: ThemeGradients;
  glass: ThemeGlass;
  // Coral→peach fill for primary CTAs. Absent on vetTheme → flat colors.forest.
  ctaGradient?: readonly [string, string];
};

const vetColors: ThemeColors = {
  bg: '#F5EFE3',
  card: '#FBF7EF',
  cardAlt: '#F2EAD8',
  field: '#F5EFE3',

  promoBg: '#EFE7D5',
  promoInk: '#5E5645',

  forest: '#2F3A2A',
  ink: '#2B2D26',
  cream: '#F1ECDE',

  gold: '#A98F5F',
  goldDeep: '#9A7C4A',
  tan: '#B79A66',
  sand: '#CBB78C',

  border: '#ECE4D3',
  borderAlt: '#EAE2D1',
  borderSoft: '#E5DBC6',

  muted: '#8B8475',
  muted2: '#9A937F',
  placeholder: '#A79F8C',

  pillScheduledBg: '#EDE4CF',
  pillScheduledFg: '#7A6A45',
  pillDoneBg: '#E7EDE2',
  pillDoneFg: '#4D6647',

  danger: '#B4543E',
};

const vetGradients: ThemeGradients = {
  wash: [vetColors.bg, vetColors.promoBg, vetColors.borderSoft],
  washLocations: [0, 0.55, 1],
  skyFog: ['#D9E7F0', '#E9F0F1', 'rgba(245,239,227,0)'],
  skyFogLocations: [0, 0.5, 1],
  scrim: ['transparent', 'rgba(20,18,12,0.55)'],
  scrimLocations: [0.35, 1],
};

const vetGlass: ThemeGlass = {
  tint: 'rgba(251,247,239,0.55)',
  border: 'rgba(229,219,198,0.65)',
  fallbackBg: 'rgba(251,247,239,0.82)',
};

export const clientTheme: Theme = { colors, gradients, glass, ctaGradient: ['#E96A47', '#F29C6E'] };
export const vetTheme: Theme = { colors: vetColors, gradients: vetGradients, glass: vetGlass };

const ThemeContext = createContext<Theme>(clientTheme);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
