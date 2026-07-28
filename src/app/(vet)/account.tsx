import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl, View } from 'react-native';
import { AccountSettings } from '@/components/more/AccountSettings';
import { SettingRow } from '@/components/more/SettingRow';
import { ErrorView } from '@/components/ui/ErrorView';
import { GlassCard } from '@/components/ui/GlassCard';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { getProfile, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { Users } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import type { Profile } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// ponytail: profile + sign-out only. The client's More carries reminders and
// treatment plans; neither is the vet's, and an empty section is worse than no
// section.
export default function VetAccount() {
  const { colors } = useTheme();
  const { user, role, signOut } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<Profile | null>(() => getProfile(user!.id));
  const [savingName, setSavingName] = useState(false);

  // Real header, skeleton content — profile card shape, then settings rows.
  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <ScreenHeader title={t('account.title')} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[150, 56, 56, 56]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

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
      <ScreenHeader title={t('account.title')} />
      <View style={{ marginBottom: 4 }}>
        <LanguageToggle />
      </View>
      {/* Manager-only. Lives here rather than in AccountSettings because the
          client's More screen renders that same component. */}
      {role === 'manager' && (
        <GlassCard style={{ paddingVertical: 4, marginTop: 16 }}>
          <SettingRow
            icon={<Users size={18} color={colors.gold} strokeWidth={1.7} />}
            label={t('team.title')}
            sub={t('team.rowSub')}
            chevron
            onPress={() => router.push('/team')}
          />
        </GlassCard>
      )}
      <AccountSettings
        profileName={data?.full_name ?? ''}
        email={user?.email ?? undefined}
        savingName={savingName}
        onSaveName={saveName}
        onSignOut={confirmSignOut}
      />
    </Screen>
  );
}
