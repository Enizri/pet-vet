import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Alert, RefreshControl, Share, Text, View } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Field } from '@/components/ui/Field';
import { IconChip } from '@/components/ui/IconChip';
import { Screen } from '@/components/ui/Screen';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { createInvite, listInvites, revokeInvite, type TeamInvite } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { formatLongDate } from '@/lib/format';
import { Stethoscope, Users } from '@/lib/icons';
import { t } from '@/lib/i18n';
import { fonts, useTheme } from '@/lib/theme';
import { useLoad } from '@/lib/useLoad';

// The manager's team screen: mint a code, hand it to a vet, watch it turn into a
// colleague. A root stack route rather than a fourth (vet) tab — expo-router
// registers every file in that group as a tab, so a manager-only one would mean
// conditional tab arrays in a bar that indexes by position.
export default function Team() {
  const { colors } = useTheme();
  const { role } = useAuth();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<TeamInvite[]>(listInvites);
  const [composing, setComposing] = useState(false);
  const [label, setLabel] = useState('');
  const [creating, setCreating] = useState(false);
  // The code just minted, held so it can be read out / shared before the list
  // swallows it into "Pending".
  const [fresh, setFresh] = useState<string | null>(null);

  // Guard only — RLS is the real boundary; every RPC here checks role server-side.
  if (role && role !== 'manager') return <Redirect href="/" />;

  async function create() {
    setCreating(true);
    try {
      const invite = await createInvite(label);
      setFresh(invite.code);
      setComposing(false);
      setLabel('');
      await reload();
    } catch (e) {
      Alert.alert(t('team.inviteFailTitle'), errorMessage(e));
    } finally {
      setCreating(false);
    }
  }

  // The bare code plus instructions, never a preferredpaws://invite?code= link:
  // useInviteCapture stamps every captured URL with intent 'client', so a vet who
  // tapped one would be sent through bind_vet, fail, and land in the client app
  // with their code already spent.
  // ponytail: a tappable vet link needs intent carried through invite.ts and
  // useInviteCapture — a separate change, not worth it while codes are read out
  // over WhatsApp anyway.
  function share(code: string) {
    Share.share({ message: t('team.shareMessage', { code }) }).catch(() => {});
  }

  function confirmRevoke(invite: TeamInvite) {
    Alert.alert(t('team.revokeTitle'), t('team.revokeBody', { code: invite.code }), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('team.revoke'),
        style: 'destructive',
        onPress: async () => {
          try {
            await revokeInvite(invite.code);
            if (fresh === invite.code) setFresh(null);
            await reload();
          } catch (e) {
            Alert.alert(t('team.revokeFailTitle'), errorMessage(e));
          }
        },
      },
    ]);
  }

  if (loading && !data)
    return (
      <Screen stagger={false} scrollEnabled={false}>
        <StackHeader title={t('team.title')} onBack={() => router.back()} />
        <View style={{ gap: 12 }}>
          <SkeletonBlocks shapes={[110, 150, 150]} />
        </View>
      </Screen>
    );
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const invites = data ?? [];
  const pending = invites.filter((i) => i.claimed_by === null);
  const team = invites.filter((i) => i.claimed_by !== null);

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <StackHeader title={t('team.title')} subtitle={t('team.subtitle')} onBack={() => router.back()} />

      {fresh ? (
        <Card style={{ alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12, color: colors.muted, textAlign: 'center' }}>
            {t('team.freshCodeBlurb')}
          </Text>
          <Text style={{ fontFamily: fonts.serif, fontSize: 40, letterSpacing: 6, color: colors.ink }}>{fresh}</Text>
          <Button label={t('team.share')} onPress={() => share(fresh)} style={{ alignSelf: 'stretch' }} />
          <Button
            label={t('common.done')}
            variant="secondary"
            onPress={() => setFresh(null)}
            style={{ alignSelf: 'stretch' }}
          />
        </Card>
      ) : composing ? (
        <Card style={{ gap: 12, marginBottom: 12 }}>
          <Field
            label={t('team.labelField')}
            value={label}
            onChangeText={setLabel}
            placeholder={t('team.labelPlaceholder')}
            autoFocus
          />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button
              label={t('common.cancel')}
              variant="secondary"
              style={{ flex: 1 }}
              onPress={() => {
                setComposing(false);
                setLabel('');
              }}
            />
            <Button label={t('team.generate')} style={{ flex: 1 }} loading={creating} onPress={create} />
          </View>
        </Card>
      ) : (
        <Button label={t('team.inviteButton')} onPress={() => setComposing(true)} style={{ marginBottom: 12 }} />
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle>{t('team.pendingSection')}</SectionTitle>
          <View style={{ gap: 10 }}>
            {pending.map((invite) => (
              <Card key={invite.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 18, letterSpacing: 3, color: colors.ink }}>
                    {invite.code}
                  </Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 2 }}>
                    {invite.label || t('team.unlabelled')}
                  </Text>
                </View>
                <Text
                  onPress={() => share(invite.code)}
                  style={{ fontFamily: fonts.sansMed, fontSize: 12, color: colors.gold }}
                >
                  {t('team.share')}
                </Text>
                <Text
                  onPress={() => confirmRevoke(invite)}
                  style={{ fontFamily: fonts.sansMed, fontSize: 12, color: colors.danger }}
                >
                  {t('team.revoke')}
                </Text>
              </Card>
            ))}
          </View>
        </>
      )}

      <SectionTitle>{t('team.teamSection')}</SectionTitle>
      {team.length === 0 ? (
        <Card style={{ alignItems: 'center', paddingVertical: 30, gap: 8 }}>
          <IconChip size={44} rounded={14}>
            <Users size={20} color={colors.gold} strokeWidth={1.7} />
          </IconChip>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>{t('team.emptyTitle')}</Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
            {t('team.emptyBody')}
          </Text>
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {team.map((invite) => (
            <Card key={invite.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <IconChip size={40} rounded={12}>
                <Stethoscope size={18} color={colors.gold} strokeWidth={1.7} />
              </IconChip>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>
                  {invite.claimedName || invite.label || t('team.vetFallback')}
                </Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                  {invite.claimed_at ? t('team.joinedOn', { date: formatLongDate(invite.claimed_at) }) : invite.code}
                </Text>
              </View>
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

function SectionTitle({ children }: { children: string }) {
  const { colors } = useTheme();
  return (
    <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginTop: 20, marginBottom: 10 }}>
      {children}
    </Text>
  );
}
