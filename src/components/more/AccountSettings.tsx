import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { Field } from '@/components/ui/Field';
import { SettingRow } from '@/components/more/SettingRow';
import { LogOut, Settings, User } from '@/lib/icons';
import { t, useLang } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';

// Name and town travel together: both are "who I am" fields, and the town only
// exists so the vet's roster can group by it (see 0008) — a second card for one
// text input would be a whole settings row for a single word.
type Draft = { name: string; city: string };

export function AccountSettings({
  profileName,
  profileCity,
  email,
  savingName,
  onSaveDetails,
  onSignOut,
  autoEdit = false,
}: {
  profileName: string;
  profileCity: string;
  email?: string;
  savingName: boolean;
  onSaveDetails: (name: string, city: string) => Promise<boolean>;
  onSignOut: () => void;
  // Open straight into the details editor ("update my details" entry points).
  // Read once, at mount — remount with a fresh `key` to re-open it.
  autoEdit?: boolean;
}) {
  const { colors } = useTheme();
  useLang(); // ensure account labels refresh even if a parent skips re-render
  const [draft, setDraft] = useState<Draft | null>(autoEdit ? { name: profileName, city: profileCity } : null);

  async function save() {
    if (draft === null) return;
    const ok = await onSaveDetails(draft.name, draft.city);
    if (ok) setDraft(null);
  }

  return (
    <>
      <Text
        style={{
          fontFamily: fonts.sansBold,
          fontSize: 13,
          color: colors.ink,
          marginTop: 24,
          marginBottom: 12,
        }}
      >
        {t('account.title')}
      </Text>
      {/* One card per setting — separate rectangles, not one stacked list. */}
      <View style={{ gap: 12 }}>
        <GlassCard style={{ paddingVertical: 4 }}>
          {draft !== null ? (
            <View style={{ padding: 12, gap: 10 }}>
              <Field
                label={t('settings.yourName')}
                value={draft.name}
                onChangeText={(name) => setDraft({ ...draft, name })}
                placeholder={t('settings.fullName')}
                autoFocus
              />
              <Field
                label={t('settings.yourCity')}
                value={draft.city}
                onChangeText={(city) => setDraft({ ...draft, city })}
                placeholder={t('settings.cityPlaceholder')}
              />
              <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted }}>
                {t('settings.cityHint')}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button
                  label={t('common.cancel')}
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => setDraft(null)}
                />
                <Button label={t('settings.save')} style={{ flex: 1 }} loading={savingName} onPress={save} />
              </View>
            </View>
          ) : (
            <SettingRow
              icon={<User size={18} color={colors.gold} strokeWidth={1.7} />}
              label={profileName || t('settings.yourProfile')}
              sub={profileCity || email}
              chevron
              onPress={() => setDraft({ name: profileName, city: profileCity })}
            />
          )}
        </GlassCard>
        {/* ponytail: notifications toggle deleted — push is deferred (VISION §6);
            a persisted-nowhere switch is worse than absence. See ISSUES 010. */}
        <GlassCard style={{ paddingVertical: 4 }}>
          <SettingRow
            icon={<Settings size={18} color={colors.gold} strokeWidth={1.7} />}
            label={t('settings.helpSupport')}
            chevron
            onPress={() =>
              Alert.alert(t('settings.helpSupport'), t('settings.helpSupportBody', { email: 'care@preferredpaws.com' }))
            }
          />
        </GlassCard>
      </View>

      <Button label={t('common.signOut')} variant="secondary" onPress={onSignOut} style={{ marginTop: 16 }} />
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          marginTop: 16,
        }}
      >
        <LogOut size={13} color={colors.muted2} strokeWidth={1.7} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>{t('settings.version')}</Text>
      </View>
      {/* CC-BY attribution for 3D pet models — see CREDITS.md */}
      <Text
        style={{
          fontFamily: fonts.sans,
          fontSize: 10,
          color: colors.muted2,
          textAlign: 'center',
          marginTop: 6,
        }}
      >
        {t('settings.attribution')}
      </Text>
    </>
  );
}
