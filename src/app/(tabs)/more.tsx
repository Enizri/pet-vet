import { useState } from 'react';
import { Alert, RefreshControl, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { IconChip } from '@/components/ui/IconChip';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ApptRow } from '@/components/appointments/ApptRow';
import { AccountSettings } from '@/components/more/AccountSettings';
import { RemindersList } from '@/components/more/RemindersList';
import { getProfile, listAppointments, listReminders, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { recentAppointments } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { Bell, FileText } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, Profile, Reminder } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function More() {
  const { user, signOut } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{
    reminders: Reminder[];
    profile: Profile | null;
    appts: Appointment[];
  }>(async () => {
    const [reminders, profile, appts] = await Promise.all([
      listReminders(),
      getProfile(user!.id),
      listAppointments(),
    ]);
    return { reminders, profile, appts };
  });
  const [view, setView] = useState('Reminders');
  const [savingName, setSavingName] = useState(false);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const reminders = (data?.reminders ?? []).filter((r) => r.status === 'upcoming');
  const profile = data?.profile ?? null;
  const recent = recentAppointments(data?.appts ?? []);

  async function saveName(name: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Name required', 'Please enter your name.');
      return false;
    }
    setSavingName(true);
    try {
      await updateProfile(user!.id, { full_name: trimmed });
      await reload();
      return true;
    } catch (e) {
      Alert.alert('Could not save', errorMessage(e));
      return false;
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
    <Screen
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />
      }
    >
      <ScreenHeader
        title="More"
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <SegmentedControl
        segments={['Reminders', 'Recent', 'Treatment Plans']}
        value={view}
        onChange={setView}
        dark={false}
      />

      {view === 'Reminders' ? (
        <RemindersList reminders={reminders} />
      ) : view === 'Recent' ? (
        <View style={{ marginTop: 18 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>
            Recent Visits
          </Text>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.length === 0 ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>
                No past visits yet.
              </Text>
            ) : (
              recent.map((a) => <ApptRow key={a.id} appt={a} />)
            )}
          </View>
        </View>
      ) : (
        <Card style={{ marginTop: 18, alignItems: 'center', paddingVertical: 34, gap: 10 }}>
          <IconChip size={52} rounded={16}>
            <FileText size={24} color={colors.gold} strokeWidth={1.5} />
          </IconChip>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>
            Treatment plans
          </Text>
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 12.5,
              color: colors.muted,
              textAlign: 'center',
            }}
          >
            Coming soon — your vet&apos;s care plans will live here.
          </Text>
        </Card>
      )}

      {/* account / settings — only under Treatment Plans, not Reminders/Recent */}
      {view === 'Treatment Plans' ? (
        <AccountSettings
          profileName={profile?.full_name ?? ''}
          email={user?.email ?? undefined}
          savingName={savingName}
          onSaveName={saveName}
          onSignOut={confirmSignOut}
        />
      ) : null}
    </Screen>
  );
}
