import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { Alert, I18nManager } from 'react-native';
import { en, type TKey } from './en';
import { he } from './he';

// Hand-rolled i18n. Two flat catalogs keyed by dotted string, a module-level
// t() so non-React code (errors.ts, hooks) can translate too, and a provider
// whose value change re-renders subscribers so their t() calls re-evaluate.
// Mirrors the app's existing hand-rolled patterns (lib/invite.ts, lib/auth.tsx).

export type Lang = 'en' | 'he';
const KEY = 'lang';
const catalogs: Record<Lang, Record<string, string>> = { en, he };

// Read synchronously by t() below. Kept in sync with the provider's state and
// seeded from storage at launch (see loadLang + LanguageProvider initial).
let currentLang: Lang = 'en';

// Look up a key in the active catalog, fall back to English, then to the raw
// key (so a missing translation shows the key, never a blank). `{name}`-style
// placeholders are filled from params.
export function t(key: TKey, params?: Record<string, string | number>): string {
  const template = catalogs[currentLang][key] ?? en[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}

export async function loadLang(): Promise<Lang> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const lang: Lang = raw === 'he' ? 'he' : 'en';
    currentLang = lang;
    // Keep native RTL in step with the stored language so a later reload lays
    // out correctly. ponytail: no auto-reload here — that risks a launch loop if
    // forceRTL doesn't persist (Expo Go). The switch itself does the reload.
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(lang === 'he');
    return lang;
  } catch {
    return 'en';
  }
}

type LangState = { lang: Lang; setLang: (next: Lang) => void };
const LangContext = createContext<LangState | undefined>(undefined);

export function LanguageProvider({ initial, children }: { initial: Lang; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  // Keep the module-level mirror in step with state (setLang also sets it
  // eagerly; this covers Fast Refresh where the module var resets but state
  // persists). loadLang already seeded it before this provider mounted.
  useEffect(() => {
    currentLang = lang;
  }, [lang]);

  const setLang = async (next: Lang) => {
    if (next === lang) return;
    currentLang = next;
    setLangState(next);
    I18nManager.allowRTL(true);
    // Persist to native. RTL layout direction only takes effect on the NEXT app
    // launch — forceRTL sets a flag the native side reads at startup.
    I18nManager.forceRTL(next === 'he');
    try {
      await AsyncStorage.setItem(KEY, next);
    } catch {
      // persistence failed — the in-memory switch still applies this session
    }
    // Do NOT programmatically reload: DevSettings.reload() is a JS-only reload
    // and under Expo Go it re-enters before native modules re-register, crashing
    // with "runtime not ready / Cannot find native module 'ExpoAsset'". forceRTL
    // needs a full native restart anyway, so ask the user to relaunch.
    // ponytail: a seamless in-app switch needs a dev-build + expo-updates
    // Updates.reloadAsync(); Expo Go can't do it.
    Alert.alert(t('lang.restartTitle'), t('lang.restartBody'));
  };

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang(): LangState {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error('useLang must be used within a LanguageProvider');
  return ctx;
}

/** Active language for non-React helpers (format.ts). Mirrors provider state. */
export function getLang(): Lang {
  return currentLang;
}
