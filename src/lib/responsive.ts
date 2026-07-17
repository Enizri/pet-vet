import { useWindowDimensions } from 'react-native';

// Single breakpoint: below = phone layout (bottom tabs), at/above = desktop web
// layout (left sidebar + centered content column).
export const DESKTOP_BREAKPOINT = 820;
export const SIDEBAR_WIDTH = 240;
export const CONTENT_MAX_WIDTH = 780;

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  return { width, height, isDesktop: width >= DESKTOP_BREAKPOINT };
}
