// Design tokens extracted from the petVet prototype.
import { createContext, useContext } from 'react';
import { I18nManager } from 'react-native';

// CLIENT palette: dusty coral over gray-plum on warm-gray glass surfaces.
// Key names kept from the original cream/forest design (forest = primary,
// gold = accent) so the ~260 existing references don't churn; the vet side
// keeps the old values via vetTheme below.
export const colors = {
  bg: '#F7F3F2', // app background (warm gray, faint blush)
  card: '#FCFAF9', // card surface
  cardAlt: '#F0E9E7', // icon chip background (gray-glass)
  field: '#F2EDEB', // inset field

  promoBg: '#EFE6E2', // warm callout card (reminders promo)
  promoInk: '#7A564B', // text on the promo card

  forest: '#BE5D4E', // primary: dusty coral (nav + primary CTAs)
  ink: '#3A2833', // headings / dark text (gray-plum)
  cream: '#F9F3F1', // text on primary

  gold: '#C08A72', // accent: muted peach
  goldDeep: '#A26D57',
  tan: '#C9A48E',
  sand: '#DFCCC0',

  border: '#E9E1DE',
  borderAlt: '#E6DEDA',
  borderSoft: '#DED2CC',

  muted: '#8E7B76',
  muted2: '#9F8F8A',
  placeholder: '#B1A49F',

  pillScheduledBg: '#F0E4DD',
  pillScheduledFg: '#96604A',
  pillDoneBg: '#EAE2E8',
  pillDoneFg: '#745064',

  danger: '#A93B2B',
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
  tint: 'rgba(248,245,244,0.5)',
  border: 'rgba(216,206,201,0.6)',
  fallbackBg: 'rgba(248,245,244,0.85)',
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

export const clientTheme: Theme = { colors, gradients, glass, ctaGradient: ['#CD6550', '#E29877'] };
export const vetTheme: Theme = { colors: vetColors, gradients: vetGradients, glass: vetGlass };

const ThemeContext = createContext<Theme>(clientTheme);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
