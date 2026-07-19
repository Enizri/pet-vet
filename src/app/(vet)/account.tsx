import { useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import { AccountSettings } from '@/components/more/AccountSettings';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { getProfile, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { colors } from '@/lib/theme';
import type { Profile } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// ponytail: profile + sign-out only. The client's More carries reminders and
// treatment plans; neither is the vet's, and an empty section is worse than no
// section.
export default function VetAccount() {
  const { user, signOut } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<Profile | null>(() => getProfile(user!.id));
  const [savingName, setSavingName] = useState(false);

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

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
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="Account" />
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
