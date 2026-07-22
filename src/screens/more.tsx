import { useState } from 'react';
import { Alert, RefreshControl, Text, View } from 'react-native';
import { GlassCard } from '@/components/ui/GlassCard';
import { ErrorView } from '@/components/ui/ErrorView';
import { IconChip } from '@/components/ui/IconChip';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { CircleButton, ScreenHeader } from '@/components/ui/ScreenHeader';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { ApptRow } from '@/components/appointments/ApptRow';
import { AccountSettings } from '@/components/more/AccountSettings';
import { RemindersList } from '@/components/more/RemindersList';
import { getProfile, listAppointments, listReminders, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { recentAppointments, upcomingAppointments } from '@/lib/booking';
import { errorMessage } from '@/lib/errors';
import { t } from '@/lib/i18n';
import { Bell, FileText } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';
import type { Appointment, Profile, Reminder } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Stable ids — never store translated labels in state, or a language switch
// leaves `view` pointing at the old language's string and nothing matches.
type MoreView = 'reminders' | 'recent' | 'plans';
const MORE_VIEWS: MoreView[] = ['reminders', 'recent', 'plans'];

export default function More() {
  const { user, signOut } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<{
    reminders: Reminder[];
    profile: Profile | null;
    appts: Appointment[];
  }>(async () => {
    const [reminders, profile, appts] = await Promise.all([listReminders(), getProfile(user!.id), listAppointments()]);
    return { reminders, profile, appts };
  });
  const [view, setView] = useState<MoreView>('reminders');
  const [savingName, setSavingName] = useState(false);
  const tabs = MORE_VIEWS.map((id) => t(`more.tab.${id}`));
  const activeLabel = t(`more.tab.${view}`);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  // Booked visits belong in Reminders too — map upcoming appointments into
  // reminder rows and merge by due date, soonest first.
  const apptReminders: Reminder[] = upcomingAppointments(data?.appts ?? []).map((a) => ({
    id: `appt-${a.id}`,
    owner_id: a.owner_id,
    pet_id: a.pet_id,
    type: 'appointment',
    title: a.service_name,
    subtitle: [a.visit_type, a.vet_name].filter(Boolean).join(' • '),
    icon: 'calendar',
    due_at: a.scheduled_at,
    status: 'upcoming',
    created_at: a.created_at,
  }));
  const reminders = [...(data?.reminders ?? []).filter((r) => r.status === 'upcoming'), ...apptReminders].sort(
    (a, b) => new Date(a.due_at ?? 0).getTime() - new Date(b.due_at ?? 0).getTime(),
  );
  const profile = data?.profile ?? null;
  const recent = recentAppointments(data?.appts ?? []);

  async function saveName(name: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert(t('account.nameRequiredTitle'), t('account.nameRequiredBody'));
      return false;
    }
    setSavingName(true);
    try {
      await updateProfile(user!.id, { full_name: trimmed });
      await reload();
      return true;
    } catch (e) {
      Alert.alert(t('account.saveFailTitle'), errorMessage(e));
      return false;
    } finally {
      setSavingName(false);
    }
  }

  function confirmSignOut() {
    Alert.alert(t('common.signOut'), t('common.signOutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('common.signOut'), style: 'destructive', onPress: () => signOut() },
    ]);
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader
        title={t('more.title')}
        right={
          <CircleButton>
            <Bell size={17} color={colors.gold} strokeWidth={1.6} />
          </CircleButton>
        }
      />

      <View style={{ marginBottom: 12 }}>
        <LanguageToggle dark={false} />
      </View>

      <SegmentedControl
        segments={tabs}
        value={activeLabel}
        onChange={(label) => {
          const idx = tabs.indexOf(label);
          if (idx >= 0) setView(MORE_VIEWS[idx]);
        }}
        dark={false}
      />

      {view === 'reminders' ? (
        <RemindersList reminders={reminders} />
      ) : view === 'recent' ? (
        <View style={{ marginTop: 18 }}>
          <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{t('more.recentVisits')}</Text>
          <View style={{ gap: 10, marginTop: 12 }}>
            {recent.length === 0 ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted }}>{t('more.noVisits')}</Text>
            ) : (
              recent.map((a) => <ApptRow key={a.id} appt={a} />)
            )}
          </View>
        </View>
      ) : (
        <GlassCard style={{ marginTop: 18, alignItems: 'center', paddingVertical: 34, gap: 10 }}>
          <IconChip size={52} rounded={16}>
            <FileText size={24} color={colors.gold} strokeWidth={1.5} />
          </IconChip>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>{t('more.plansTitle')}</Text>
          <Text
            style={{
              fontFamily: fonts.sans,
              fontSize: 12.5,
              color: colors.muted,
              textAlign: 'center',
            }}
          >
            {t('more.plansSoon')}
          </Text>
        </GlassCard>
      )}

      {/* account / settings — only under Treatment Plans, not Reminders/Recent */}
      {view === 'plans' ? (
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
