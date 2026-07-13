import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Divider, SettingRow } from '@/components/more/SettingRow';
import { LogOut, Settings, User } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export function AccountSettings({
  profileName,
  email,
  savingName,
  onSaveName,
  onSignOut,
}: {
  profileName: string;
  email?: string;
  savingName: boolean;
  onSaveName: (name: string) => Promise<boolean>;
  onSignOut: () => void;
}) {
  const [editingName, setEditingName] = useState<string | null>(null);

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
        Account
      </Text>
      <Card style={{ paddingVertical: 4 }}>
        {editingName !== null ? (
          <View style={{ padding: 12, gap: 10 }}>
            <Field
              label="Your name"
              value={editingName}
              onChangeText={setEditingName}
              placeholder="Full name"
              autoFocus
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button
                label="Cancel"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => setEditingName(null)}
              />
              <Button label="Save" style={{ flex: 1 }} loading={savingName} onPress={save} />
            </View>
          </View>
        ) : (
          <SettingRow
            icon={<User size={18} color={colors.gold} strokeWidth={1.7} />}
            label={profileName || 'Your profile'}
            sub={email}
            chevron
            onPress={() => setEditingName(profileName)}
          />
        )}
        <Divider />
        {/* ponytail: notifications toggle deleted — push is deferred (VISION §6);
            a persisted-nowhere switch is worse than absence. See ISSUES 010. */}
        <SettingRow
          icon={<Settings size={18} color={colors.gold} strokeWidth={1.7} />}
          label="Help & Support"
          chevron
          onPress={() =>
            Alert.alert(
              'Help & Support',
              "Email care@preferredpaws.com and we'll get back within a day.",
            )
          }
        />
      </Card>

      <Button label="Sign Out" variant="secondary" onPress={onSignOut} style={{ marginTop: 16 }} />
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
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>
          Preferred Paws • v1.0
        </Text>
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
        3D pet models: Cat by Poly by Google (CC-BY) • Husky by Quaternius (CC0)
      </Text>
    </>
  );
}
