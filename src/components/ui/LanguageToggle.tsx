import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { useLang, type Lang } from '@/lib/i18n';

// EN | עברית switch. Thin wrapper over SegmentedControl: maps the two labels to
// the two language codes. Switching triggers a reload (see lib/i18n), so this
// is fire-and-forget.
const LABELS: Record<Lang, string> = { en: 'EN', he: 'עברית' };
const BY_LABEL: Record<string, Lang> = { EN: 'en', עברית: 'he' };

export function LanguageToggle({ dark }: { dark?: boolean }) {
  const { lang, setLang } = useLang();
  return (
    <SegmentedControl
      segments={['EN', 'עברית']}
      value={LABELS[lang]}
      onChange={(label) => setLang(BY_LABEL[label])}
      dark={dark}
    />
  );
}
