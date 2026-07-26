// Design tokens extracted from the petVet prototype.
import { createContext, useContext } from 'react';
import { I18nManager } from 'react-native';

// CLIENT palette: Airbnb. White page, white cards separated by hairlines rather
// than tone, near-black ink, gray secondary surfaces, Rausch pink as the one
// accent. Sampled off Airbnb iOS screens (page #FFFFFF, secondary #F7F7F7,
// hairline #EBEBEB/#DDDDDD, Reserve button #E61E4D→#FF385C).
// Key names kept from the original cream/forest design (forest = primary,
// gold = accent) so the ~260 existing references don't churn; the vet side
// keeps the old values via vetTheme below.
export const colors = {
  bg: '#FFFFFF', // app background
  card: '#FFFFFF', // card surface — separated by hairline + shadow, not tone
  cardAlt: '#F7F7F7', // icon chip background
  field: '#F7F7F7', // inset field

  promoBg: '#F7F7F7', // callout card
  promoInk: '#5E5E5E', // text on the promo card

  forest: '#222222', // primary: near-black (nav + selected chips)
  cta: '#222222', // bar button fill
  ink: '#222222', // headings / dark text
  cream: '#FFFFFF', // text on primary

  // Icon strokes and eyebrow labels inside cards. Airbnb draws these
  // near-black and keeps Rausch for the few brand moments (below), so this slot
  // is neutral even though the key is called gold.
  gold: '#222222',
  goldDeep: '#717171',
  accent: '#FF385C', // Rausch — the focused tab, and nothing else so far
  tan: '#B0B0B0',
  sand: '#DDDDDD',

  border: '#EBEBEB',
  borderAlt: '#E4E4E4',
  borderSoft: '#DDDDDD',

  muted: '#717171', // secondary label
  muted2: '#8A8A8A',
  placeholder: '#B0B0B0',

  pillScheduledBg: '#F7F7F7',
  pillScheduledFg: '#222222',
  pillDoneBg: '#F2F2F2',
  pillDoneFg: '#5E5E5E',

  danger: '#C13515', // Airbnb's error red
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
  // Flat: the client page is one tone, colors.bg, top to bottom. It used to
  // darken into promoBg and borderSoft down the screen, which meant the page was
  // only ever the background colour at its very top edge. Kept as three stops so
  // the vet wash (which does graduate) shares one shape.
  wash: [colors.bg, colors.bg, colors.bg] as const,
  washLocations: [0, 0.55, 1] as const,
  // Pale gray fog at the top of auth screens.
  skyFog: ['#F2F2F2', '#FAFAFA', 'rgba(255,255,255,0)'] as const,
  skyFogLocations: [0, 0.5, 1] as const,
  // Editorial photo hero: transparent → black for title legibility.
  scrim: ['transparent', 'rgba(0,0,0,0.55)'] as const,
  scrimLocations: [0.35, 1] as const,
} as const;

// Frosted cards over the wash. GlassView uses tint/border on iOS 26+;
// fallbackBg covers Android / older iOS where liquid glass is unavailable.
export const glass = {
  tint: 'rgba(255,255,255,0.72)',
  border: 'rgba(0,0,0,0.06)',
  fallbackBg: 'rgba(255,255,255,0.9)',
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
  cta: '#2F3A2A',
  ink: '#2B2D26',
  cream: '#F1ECDE',

  gold: '#A98F5F',
  goldDeep: '#9A7C4A',
  accent: '#A98F5F',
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
  ambientGlow: false,
};
export const vetTheme: Theme = { colors: vetColors, gradients: vetGradients, glass: vetGlass };

const ThemeContext = createContext<Theme>(clientTheme);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
