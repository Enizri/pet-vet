import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { GlassCard } from '@/components/ui/GlassCard';
import { Field } from '@/components/ui/Field';
import { SettingRow } from '@/components/more/SettingRow';
import { LogOut, Settings, User } from '@/lib/icons';
import { t, useLang } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';

export function AccountSettings({
  profileName,
  email,
  savingName,
  onSaveName,
  onSignOut,
  autoEdit = false,
}: {
  profileName: string;
  email?: string;
  savingName: boolean;
  onSaveName: (name: string) => Promise<boolean>;
  onSignOut: () => void;
  // Open straight into the name editor ("update my details" entry points).
  // Read once, at mount — remount with a fresh `key` to re-open it.
  autoEdit?: boolean;
}) {
  const { colors } = useTheme();
  useLang(); // ensure account labels refresh even if a parent skips re-render
  const [editingName, setEditingName] = useState<string | null>(autoEdit ? profileName : null);

  async function save() {
    if (editingName === null) return;
    const ok = await onSaveName(editingName);
    if (ok) setEditingName(null);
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
          {editingName !== null ? (
            <View style={{ padding: 12, gap: 10 }}>
              <Field
                label={t('settings.yourName')}
                value={editingName}
                onChangeText={setEditingName}
                placeholder={t('settings.fullName')}
                autoFocus
              />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button
                  label={t('common.cancel')}
                  variant="secondary"
                  style={{ flex: 1 }}
                  onPress={() => setEditingName(null)}
                />
                <Button label={t('settings.save')} style={{ flex: 1 }} loading={savingName} onPress={save} />
              </View>
            </View>
          ) : (
            <SettingRow
              icon={<User size={18} color={colors.gold} strokeWidth={1.7} />}
              label={profileName || t('settings.yourProfile')}
              sub={email}
              chevron
              onPress={() => setEditingName(profileName)}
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
