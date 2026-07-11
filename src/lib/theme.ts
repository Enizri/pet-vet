// Design tokens extracted from the Preferred Paws prototype.

export const colors = {
  bg: '#F5EFE3',          // app background (cream)
  card: '#FBF7EF',        // card surface
  cardAlt: '#F2EAD8',     // icon chip background
  field: '#F5EFE3',       // inset field

  promoBg: '#EFE7D5',     // warm callout card (reminders promo)
  promoInk: '#5E5645',    // text on the promo card

  forest: '#2F3A2A',      // nav + primary CTAs
  ink: '#2B2D26',         // headings / dark text
  cream: '#F1ECDE',       // text on forest

  gold: '#A98F5F',        // primary accent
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
export const fonts = {
  serif: 'CormorantGaramond_600SemiBold',
  serifMed: 'CormorantGaramond_500Medium',
  serifItalic: 'CormorantGaramond_500Medium_Italic',
  sans: 'Mulish_400Regular',
  sansMed: 'Mulish_600SemiBold',
  sansBold: 'Mulish_700Bold',
} as const;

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
