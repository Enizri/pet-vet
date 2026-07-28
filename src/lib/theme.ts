// Design tokens extracted from the petVet prototype.
import { createContext, useContext } from 'react';
import { I18nManager } from 'react-native';

// CLIENT palette: Airbnb. White page, white cards separated by hairlines rather
// than tone, near-black ink, gray secondary surfaces, Rausch pink as the one
// accent. Sampled off Airbnb iOS screens (page #FFFFFF, secondary #F7F7F7,
// hairline #EBEBEB/#DDDDDD, Reserve button #E61E4D→#FF385C).
// Key names kept from the original cream/forest design (forest = primary,
// gold = accent) so the ~260 existing references don't churn.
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
// One look for both roles. The vet side used to inject its own cream/forest
// palette here (vetTheme, deleted); it now renders the same tokens as the
// client, so the seam below has a single value. Kept as a context anyway —
// ~25 shared ui/ primitives read useTheme(), and rewriting them all to static
// imports is churn for no gain. Client-only files keep the static imports.

// Widened shapes: the exported client tokens are `as const` (literal types), so
// a theme value needs string/number-typed mirrors of the same keys.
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
  // Ambient corner glows in ScreenBackground. Off for the flat iOS look; a
  // theme that omits it keeps them.
  ambientGlow?: boolean;
};

export const clientTheme: Theme = {
  colors,
  gradients,
  glass,
  ambientGlow: false,
};

const ThemeContext = createContext<Theme>(clientTheme);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
