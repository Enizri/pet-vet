// Design tokens extracted from the petVet prototype.
import { I18nManager } from 'react-native';

export const colors = {
  bg: '#F5EFE3', // app background (cream)
  card: '#FBF7EF', // card surface
  cardAlt: '#F2EAD8', // icon chip background
  field: '#F5EFE3', // inset field

  promoBg: '#EFE7D5', // warm callout card (reminders promo)
  promoInk: '#5E5645', // text on the promo card

  forest: '#2F3A2A', // nav + primary CTAs
  ink: '#2B2D26', // headings / dark text
  cream: '#F1ECDE', // text on forest

  gold: '#A98F5F', // primary accent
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

// 4pt spacing scale
export const sp = (n: number) => n * 4;
