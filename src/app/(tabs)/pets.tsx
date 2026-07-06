import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { Pressable, RefreshControl, Text, View } from 'react-native';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { ErrorView } from '../../components/ErrorView';
import { IconChip } from '../../components/IconChip';
import { Loading } from '../../components/Loading';
import { Screen } from '../../components/Screen';
import { CircleButton, ScreenHeader } from '../../components/ScreenHeader';
import { SectionTitle } from '../../components/SectionTitle';
import { listCareEvents, listPets } from '../../lib/api';
import { ageString, formatLongDate } from '../../lib/format';
import { CareIconMap, ChevronRight, Heart, Paw, Plus, Scale } from '../../lib/icons';
import { colors, fonts, radius } from '../../lib/theme';
import type { CareEvent, Pet } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

type PetsData = { pets: Pet[]; primary: Pet | null; events: CareEvent[] };

export default function Pets() {
  const router = useRouter();
  const { data, loading, refreshing, error, reload, refresh } = useLoad<PetsData>(async () => {
    const pets = await listPets();
    const primary = pets[0] ?? null;
    const events = primary ? await listCareEvents(primary.id) : [];
    return { pets, primary, events };
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const pets = data?.pets ?? [];
  const primary = data?.primary ?? null;
  const events = data?.events ?? [];
  const lastVisit = events[0]?.occurred_at ?? null;

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader
        title="My Pets"
        right={<CircleButton onPress={() => router.push('/pet/new')}><Plus size={17} color={colors.gold} strokeWidth={1.8} /></CircleButton>}
      />

      {!primary ? (
        <Pressable onPress={() => router.push('/pet/new')}>
          <Card style={{ alignItems: 'center', paddingVertical: 34, gap: 10 }}>
            <IconChip size={56} rounded={18}><Paw size={28} color={colors.gold} /></IconChip>
            <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>Add your first pet</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
              Breed, age, weight, allergies, and a photo.
            </Text>
          </Card>
        </Pressable>
      ) : (
        <>
          {/* primary pet */}
          <Card>
            <View style={{ flexDirection: 'row', gap: 14 }}>
              {primary.photo_url ? (
                <Image source={{ uri: primary.photo_url }} style={{ width: 86, height: 86, borderRadius: 20, backgroundColor: colors.cardAlt }} contentFit="cover" />
              ) : (
                <View style={{ width: 86, height: 86, borderRadius: 20, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}><Paw size={34} color={colors.sand} /></View>
              )}
              <View style={{ flex: 1, paddingTop: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={{ fontFamily: fonts.serif, fontSize: 25, color: colors.ink }}>{primary.name}</Text>
                  <Paw size={15} color={colors.tan} />
                </View>
                <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 4 }}>{primary.breed}</Text>
                <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}>
                  {[ageString(primary.birthdate), primary.sex, primary.spayed ? (primary.sex === 'Male' ? 'Neutered' : 'Spayed') : null].filter(Boolean).join(' • ')}
                </Text>
                <View style={{ marginTop: 9, alignSelf: 'flex-start' }}><Badge label="Primary Pet" /></View>
              </View>
            </View>

            <View style={{ height: 1, backgroundColor: colors.borderAlt, marginVertical: 15 }} />

            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
              <InfoCell icon={<Scale size={18} color={colors.gold} strokeWidth={1.6} />} label="Weight" value={primary.weight_lbs ? `${primary.weight_lbs} lbs` : '—'} />
              <InfoCell icon={<Heart size={18} color={colors.gold} strokeWidth={1.6} />} label="Allergies" value={primary.allergies.length ? primary.allergies.join(', ') : 'None'} />
              <InfoCell icon={<Paw size={18} color={colors.gold} />} label="Sex" value={primary.sex || '—'} />
              <InfoCell icon={<CareIconShield />} label="Last Visit" value={lastVisit ? formatLongDate(lastVisit) : '—'} />
            </View>

            <View style={{ height: 1, backgroundColor: colors.borderAlt, marginTop: 15, marginBottom: 13 }} />
            <Pressable onPress={() => router.push(`/pet/${primary.id}`)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 11, letterSpacing: 1, color: colors.ink }}>VIEW FULL PROFILE</Text>
              <ChevronRight size={15} color={colors.gold} strokeWidth={2} />
            </Pressable>
          </Card>

          {/* secondary pets */}
          {pets.slice(1).map((p) => (
            <Pressable key={p.id} onPress={() => router.push(`/pet/${p.id}`)} style={{ marginTop: 12 }}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 13 }}>
                {p.photo_url ? (
                  <Image source={{ uri: p.photo_url }} style={{ width: 54, height: 54, borderRadius: 27 }} contentFit="cover" />
                ) : (
                  <View style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}><Paw size={22} color={colors.sand} /></View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>{p.name}</Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted }}>{p.breed}</Text>
                </View>
                <ChevronRight size={17} color={colors.muted2} strokeWidth={1.9} />
              </Card>
            </Pressable>
          ))}

          {/* care timeline */}
          <View style={{ marginTop: 20 }}>
            <SectionTitle title="Care Timeline" />
          </View>
          <Card style={{ marginTop: 12, paddingVertical: 4 }}>
            {events.length === 0 ? (
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, padding: 12 }}>No care history yet.</Text>
            ) : (
              events.map((e, i) => {
                const Icon = CareIconMap[e.icon] ?? CareIconMap.star;
                return (
                  <View key={e.id} style={{ flexDirection: 'row', gap: 13, paddingVertical: 13 }}>
                    <View style={{ alignItems: 'center' }}>
                      <IconChip size={34} rounded={17}><Icon size={16} color={colors.goldDeep} strokeWidth={1.7} /></IconChip>
                      {i < events.length - 1 ? <View style={{ flex: 1, width: 1.5, backgroundColor: colors.borderAlt, marginTop: 4 }} /> : null}
                    </View>
                    <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-between' }}>
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{e.title}</Text>
                        {e.subtitle ? <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 2 }}>{e.subtitle}</Text> : null}
                      </View>
                      <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>{formatLongDate(e.occurred_at)}</Text>
                    </View>
                  </View>
                );
              })
            )}
          </Card>
        </>
      )}
    </Screen>
  );
}

function InfoCell({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <View style={{ width: '50%', flexDirection: 'row', alignItems: 'center', gap: 9, paddingRight: 8 }}>
      {icon}
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.sans, fontSize: 10, color: colors.muted2 }}>{label}</Text>
        <Text style={{ fontFamily: fonts.sansBold, fontSize: 12.5, color: colors.ink }} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

// small shield-check for "last visit" cell
function CareIconShield() {
  const Icon = CareIconMap.shieldcheck;
  return <Icon size={18} color={colors.gold} strokeWidth={1.6} />;
}
