import { useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { ErrorView } from '../../components/ErrorView';
import { Field } from '../../components/Field';
import { IconChip } from '../../components/IconChip';
import { Loading } from '../../components/Loading';
import { Screen } from '../../components/Screen';
import { CircleButton, ScreenHeader } from '../../components/ScreenHeader';
import { SegmentedControl } from '../../components/SegmentedControl';
import { getProfile, listReminders, updateProfile } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { dueLabel } from '../../lib/format';
import { Bell, ChevronRight, FileText, LogOut, Paw, ReminderIconMap, Settings, User } from '../../lib/icons';
import { colors, fonts } from '../../lib/theme';
import type { Profile, Reminder } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

export default function More() {
  const { user, signOut } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{ reminders: Reminder[]; profile: Profile | null }>(async () => {
    const [reminders, profile] = await Promise.all([listReminders(), getProfile(user!.id)]);
    return { reminders, profile };
  });
  const [view, setView] = useState('Reminders');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const reminders = (data?.reminders ?? []).filter((r) => r.status === 'upcoming');
  const profile = data?.profile ?? null;

  async function saveName() {
    const name = editingName?.trim();
    if (!name) {
      Alert.alert('Name required', 'Please enter your name.');
      return;
    }
    setSavingName(true);
    try {
      await updateProfile(user!.id, { full_name: name });
      await reload();
      setEditingName(null);
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? String(e));
    } finally {
      setSavingName(false);
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out', 'Sign out of Preferred Paws?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="More" right={<CircleButton><Bell size={17} color={colors.gold} strokeWidth={1.6} /></CircleButton>} />

      <SegmentedControl segments={['Reminders', 'Treatment Plans']} value={view} onChange={setView} dark={false} />

      {view === 'Reminders' ? (
        <View style={{ marginTop: 18 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>Upcoming</Text>
          <View style={{ gap: 10, marginTop: 12 }}>
            {reminders.length === 0 ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>No reminders yet.</Text>
            ) : (
              reminders.map((r) => {
                const Icon = ReminderIconMap[r.icon] ?? ReminderIconMap.calendar;
                return (
                  <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 13, padding: 13 }}>
                    <IconChip size={40} rounded={12}><Icon size={19} color={colors.goldDeep} strokeWidth={1.6} /></IconChip>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{r.title}</Text>
                      {r.subtitle ? <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>{r.subtitle}</Text> : null}
                    </View>
                    <Badge label={dueLabel(r.due_at)} />
                  </Card>
                );
              })
            )}
          </View>

          <Card style={{ marginTop: 16, backgroundColor: '#EFE7D5', borderColor: colors.borderSoft, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.serifItalic, fontSize: 15, color: '#5E5645' }}>Never miss a moment of care.</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 3, lineHeight: 16 }}>
                We'll gently remind you so your pet stays happy and healthy.
              </Text>
            </View>
            <Paw size={34} color={colors.sand} />
          </Card>
        </View>
      ) : (
        <Card style={{ marginTop: 18, alignItems: 'center', paddingVertical: 34, gap: 10 }}>
          <IconChip size={52} rounded={16}><FileText size={24} color={colors.gold} strokeWidth={1.5} /></IconChip>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>Treatment plans</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>Coming soon — your vet's care plans will live here.</Text>
        </Card>
      )}

      {/* account / settings */}
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginTop: 24, marginBottom: 12 }}>Account</Text>
      <Card style={{ paddingVertical: 4 }}>
        {editingName !== null ? (
          <View style={{ padding: 12, gap: 10 }}>
            <Field label="Your name" value={editingName} onChangeText={setEditingName} placeholder="Full name" autoFocus />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Button label="Cancel" variant="secondary" style={{ flex: 1 }} onPress={() => setEditingName(null)} />
              <Button label="Save" style={{ flex: 1 }} loading={savingName} onPress={saveName} />
            </View>
          </View>
        ) : (
          <SettingRow
            icon={<User size={18} color={colors.gold} strokeWidth={1.7} />}
            label={profile?.full_name || 'Your profile'}
            sub={user?.email ?? undefined}
            chevron
            onPress={() => setEditingName(profile?.full_name ?? '')}
          />
        )}
        <Divider />
        {/* ponytail: notifications toggle deleted — push is deferred (VISION §6);
            a persisted-nowhere switch is worse than absence. See ISSUES 010. */}
        <SettingRow
          icon={<Settings size={18} color={colors.gold} strokeWidth={1.7} />}
          label="Help & Support"
          chevron
          onPress={() => Alert.alert('Help & Support', "Email care@preferredpaws.com and we'll get back within a day.")}
        />
      </Card>

      <Button label="Sign Out" variant="secondary" onPress={confirmSignOut} style={{ marginTop: 16 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
        <LogOut size={13} color={colors.muted2} strokeWidth={1.7} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>Preferred Paws • v1.0</Text>
      </View>
      {/* CC-BY attribution for 3D pet models — see CREDITS.md */}
      <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2, textAlign: 'center', marginTop: 6 }}>
        3D pet models: Cat by Poly by Google (CC-BY) • Husky by Quaternius (CC0)
      </Text>
    </Screen>
  );
}

function SettingRow({ icon, label, sub, right, chevron, onPress }: { icon: React.ReactNode; label: string; sub?: string; right?: React.ReactNode; chevron?: boolean; onPress?: () => void }) {
  const row = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 13, paddingVertical: 14, paddingHorizontal: 12 }}>
      <IconChip size={36} rounded={11}>{icon}</IconChip>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.ink }}>{label}</Text>
        {sub ? <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 1 }}>{sub}</Text> : null}
      </View>
      {right ?? (chevron ? <ChevronRight size={17} color={colors.muted2} strokeWidth={1.9} /> : null)}
    </View>
  );
  return onPress ? <Pressable onPress={onPress}>{row}</Pressable> : row;
}

function Divider() {
  return <View style={{ height: 1, backgroundColor: colors.borderAlt, marginHorizontal: 12 }} />;
}
