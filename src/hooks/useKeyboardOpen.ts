import { useEffect, useState } from 'react';
import { Keyboard, Platform } from 'react-native';

// True while the soft keyboard is up. Screens use it to fold decorative header
// art away so the fields still fit in what's left of the viewport —
// KeyboardAvoidingView lifts the content but nothing auto-scrolls to the
// focused field on either platform.
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const showEvt = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvt = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const show = Keyboard.addListener(showEvt, () => setOpen(true));
    const hide = Keyboard.addListener(hideEvt, () => setOpen(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return open;
}
