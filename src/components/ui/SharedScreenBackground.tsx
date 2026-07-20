import { createContext, useContext } from 'react';

// When true, a parent (the client tab pager) already paints ScreenBackground,
// so Screen / messages should stay transparent and not stack a second wash.
export const SharedScreenBackgroundContext = createContext(false);

export function useSharedScreenBackground() {
  return useContext(SharedScreenBackgroundContext);
}
