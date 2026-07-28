import { router } from 'expo-router';
import { Alert, RefreshControl, Text, View, type ViewStyle } from 'react-native';
import { Tile } from '@/components/more/ProfileTiles';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { ErrorView } from '@/components/ui/ErrorView';
import { LanguageToggle } from '@/components/ui/LanguageToggle';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { getProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Clock, LogOut, Settings, SquarePen, Stethoscope, User, Users } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import type { Profile } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

// Sectioned tile grid ("all actions" style): a titled section per group, square
// icon tiles three to a row. Keeps a lone tile at tile width instead of letting
// it stretch across the row.
const tileStyle: ViewStyle = { flexBasis: '30%', maxWidth: '32%' };
const gridStyle: ViewStyle = { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 };

export default function VetAccount() {
  const { colors } = useTheme();
  const { user, role, signOut } = useAuth();
  const { refreshing, error, reload, refresh, data, loading } = useLoad<Profile | null>(() => getProfile(user!.id));

  // Real header, skeleton content — a tile-row shape per section.
  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <ScreenHeader title={t('account.title')} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[104, 104, 104]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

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

      {/* Same front matter as the client's More menu: who's signed in. */}
      <View style={{ alignItems: 'center', gap: 8, marginTop: 16 }}>
        <Avatar name={data?.full_name ?? ''} size={78} />
        <Text style={{ fontFamily: fonts.serif, fontSize: 22, color: colors.ink }} numberOfLines={1}>
          {data?.full_name ?? ''}
        </Text>
        {user?.email ? (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted }} numberOfLines={1}>
            {user.email}
          </Text>
        ) : null}
      </View>

      <View style={{ marginTop: 20 }}>
        <SectionTitle title={t('vet.quickActions')} />
      </View>
      <View style={gridStyle}>
        <Tile
          Icon={Stethoscope}
          label={t('vet.manageServices')}
          style={tileStyle}
          onPress={() => router.push('/services')}
        />
        <Tile Icon={Clock} label={t('vet.workingHours')} style={tileStyle} onPress={() => router.push('/hours')} />
        {role === 'manager' && (
          <Tile Icon={Users} label={t('team.title')} style={tileStyle} onPress={() => router.push('/team')} />
        )}
        <Tile
          Icon={User}
          label={t('vet.viewClients')}
          style={tileStyle}
          onPress={() => router.navigate('/(vet)/clients')}
        />
      </View>

      <View style={{ marginTop: 24 }}>
        <SectionTitle title={t('account.title')} />
      </View>
      <View style={gridStyle}>
        <Tile
          Icon={SquarePen}
          label={t('more.tileDetails')}
          style={tileStyle}
          onPress={() => router.push('/account/details')}
        />
        <Tile
          Icon={Settings}
          label={t('settings.helpSupport')}
          style={tileStyle}
          onPress={() =>
            Alert.alert(t('settings.helpSupport'), t('settings.helpSupportBody', { email: 'care@preferredpaws.com' }))
          }
        />
      </View>

      <Button label={t('common.signOut')} variant="secondary" onPress={confirmSignOut} style={{ marginTop: 24 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
        <LogOut size={13} color={colors.muted2} strokeWidth={1.7} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>{t('settings.version')}</Text>
      </View>
      {/* CC-BY attribution for 3D pet models — see CREDITS.md */}
      <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2, textAlign: 'center', marginTop: 6 }}>
        {t('settings.attribution')}
      </Text>
    </Screen>
  );
}
