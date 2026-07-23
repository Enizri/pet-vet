// Design tokens extracted from the petVet prototype.
import { createContext, useContext } from 'react';
import { I18nManager } from 'react-native';

// CLIENT palette: dusty coral over gray-plum on warm-gray glass surfaces.
// Key names kept from the original cream/forest design (forest = primary,
// gold = accent) so the ~260 existing references don't churn; the vet side
// keeps the old values via vetTheme below.
// Neutral iOS-style light surfaces (systemGroupedBackground grays + white cards)
// with the coral/peach accents kept — clean/professional, not warm/luxury.
export const colors = {
  bg: '#F2F2F7', // app background (iOS grouped gray)
  card: '#FFFFFF', // card surface (white)
  cardAlt: '#E9E9EF', // icon chip background (neutral fill)
  field: '#F2F2F7', // inset field

  promoBg: '#ECECF1', // callout card (light neutral)
  promoInk: '#55555A', // text on the promo card

  forest: '#0A84FF', // primary: Apple system blue (nav + primary CTAs)
  ink: '#1C1C1E', // headings / dark text (iOS label near-black)
  cream: '#FFFFFF', // text on primary

  gold: '#5E5CE6', // accent: Apple indigo
  goldDeep: '#4B49C8',
  tan: '#8DA8E8',
  sand: '#C4D5F2',

  border: '#E3E3E8',
  borderAlt: '#DEDEE3',
  borderSoft: '#D2D2D9',

  muted: '#8A8A8E', // iOS secondary label gray
  muted2: '#9C9CA2',
  placeholder: '#B4B4BA',

  pillScheduledBg: '#E4F0FF',
  pillScheduledFg: '#0A6DD8',
  pillDoneBg: '#EAEAF0',
  pillDoneFg: '#5C5C64',

  danger: '#FF3B30', // Apple system red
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
  // Soft gray dawn fog at the top of auth screens.
  skyFog: ['#E9DED9', '#F2ECE9', 'rgba(247,243,242,0)'] as const,
  skyFogLocations: [0, 0.5, 1] as const,
  // Editorial photo hero: transparent → soft plum-dark for title legibility.
  scrim: ['transparent', 'rgba(42,30,38,0.55)'] as const,
  scrimLocations: [0.35, 1] as const,
} as const;

// Frosted cards over the wash. GlassView uses tint/border on iOS 26+;
// fallbackBg covers Android / older iOS where liquid glass is unavailable.
export const glass = {
  tint: 'rgba(250,251,255,0.6)',
  border: 'rgba(255,255,255,0.6)',
  fallbackBg: 'rgba(255,255,255,0.7)',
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
  // Ambient corner glows in ScreenBackground. Off for the flat iOS client look;
  // undefined (vet) keeps them.
  ambientGlow?: boolean;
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

export const clientTheme: Theme = {
  colors,
  gradients,
  glass,
  ctaGradient: ['#0A84FF', '#4AA3FF'],
  ambientGlow: false,
};
export const vetTheme: Theme = { colors: vetColors, gradients: vetGradients, glass: vetGlass };

const ThemeContext = createContext<Theme>(clientTheme);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
