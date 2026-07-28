import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
// gesture-handler's ScrollView, not RN's — the root stack's back swipe spans the
// full width, so a plain ScrollView loses every vertical drag to it (see
// pet/[id].tsx).
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorView } from '@/components/ui/ErrorView';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { GlassCard } from '@/components/ui/GlassCard';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Reveal } from '@/components/ui/Reveal';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { AccountSettings } from '@/components/more/AccountSettings';
import { getProfile, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { t, useLang } from '@/lib/i18n';
import type { TKey } from '@/lib/i18n/en';
import { colors, fonts } from '@/lib/theme';
import type { Profile } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// The three account tiles on the More menu each push here. One route, one
// `panel` param — same shape as records/[petId]. The stack supplies the
// slide-in and the interactive back swipe; Reveal cascades the content.
type Panel = 'access' | 'settings' | 'details';

const TITLES: Record<Panel, TKey> = {
  access: 'more.tileAccess',
  settings: 'more.tileSettings',
  details: 'more.tileDetails',
};

export default function AccountPanel() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const router = useRouter();
  const { panel } = useLocalSearchParams<{ panel: string }>();
  const view: Panel = panel === 'access' || panel === 'details' ? panel : 'settings';
  const { user, signOut } = useAuth();
  const { data, loading, error, reload } = useLoad<Profile | null>(() => getProfile(user!.id));
  const [savingName, setSavingName] = useState(false);

  async function saveDetails(name: string, city: string): Promise<boolean> {
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert(t('account.nameRequiredTitle'), t('account.nameRequiredBody'));
      return false;
    }
    setSavingName(true);
    try {
      // Blank town → null, not '': the vet roster groups on it, and one empty
      // string among the nulls would open a second "no town" bucket.
      await updateProfile(user!.id, { full_name: trimmed, city: city.trim() || null });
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
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <StackHeader title={t(TITLES[view])} onBack={() => router.back()} />

        {loading && !data ? (
          // Not SkeletonScreen: the header above already ate the top inset.
          <View style={{ padding: 20, gap: 12 }}>
            <SkeletonBlocks shapes={[104, 76, 76, 62]} />
          </View>
        ) : error && !data ? (
          <ErrorView message={error} onRetry={reload} />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
            {view === 'access' ? (
              <Reveal order={0}>
                <GlassCard style={{ padding: 18, gap: 6 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>
                    {t('more.accessTitle')}
                  </Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, lineHeight: 17 }}>
                    {t('more.accessSoon')}
                  </Text>
                </GlassCard>
              </Reveal>
            ) : (
              <>
                {view === 'settings' ? (
                  <Reveal order={0}>
                    <LanguageToggle dark={false} />
                  </Reveal>
                ) : null}
                {/* ponytail: `details` and `settings` share one AccountSettings,
                    so the details screen also carries help/sign-out. Splitting it
                    means churning the vet account screen too — do that only if
                    the duplication actually bothers someone. */}
                <Reveal order={1}>
                  <AccountSettings
                    autoEdit={view === 'details'}
                    profileName={data?.full_name ?? ''}
                    profileCity={data?.city ?? ''}
                    email={user?.email ?? undefined}
                    savingName={savingName}
                    onSaveDetails={saveDetails}
                    onSignOut={confirmSignOut}
                  />
                </Reveal>
              </>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
    </View>
  );
}
