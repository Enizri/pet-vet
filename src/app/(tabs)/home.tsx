import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Modal, Pressable, RefreshControl, Text, View } from 'react-native';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { PetModel3D } from '../../components/PetModel3D';
import { IconChip } from '../../components/IconChip';
import { Screen } from '../../components/Screen';
import { Loading } from '../../components/Loading';
import { ErrorView } from '../../components/ErrorView';
import { getPrimaryPet, getProfile, listAppointments, listCareEvents } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { ageString, formatApptDateTime, formatLongDate } from '../../lib/format';
import { CalendarPlus, FileText, House, Paw, Phone } from '../../lib/icons';
import { petModelAvailable } from '../../lib/petModels';
import { colors, fonts, radius } from '../../lib/theme';
import type { Appointment, Pet, Profile } from '../../lib/types';
import { useLoad } from '../../lib/useLoad';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

// Bundled fallbacks for the hero card when the pet has no photo ('Other' keeps the Paw icon).
const placeholderImage: Record<string, number> = {
  Dog: require('../../../assets/images/placeholder-dog.jpg'),
  Cat: require('../../../assets/images/placeholder-cat.jpg'),
};

type HomeData = {
  profile: Profile | null;
  pet: Pet | null;
  nextAppt: Appointment | null;
  hasVaccines: boolean;
};

export default function Home() {
  const router = useRouter();
  const { user } = useAuth();
  // Photo card by default; chip swaps to the interactive 3D model. Not persisted.
  const [show3D, setShow3D] = useState(false);
  // Fullscreen 3D viewer (pinch-zoom/pan enabled there, off in the card).
  const [fullscreen3D, setFullscreen3D] = useState(false);
  // While a finger is on the 3D WebView, freeze the page scroll so orbit drags
  // don't scroll the screen instead of the model.
  const [scrollLock, setScrollLock] = useState(false);
  // Active 3D clip (shared by the card + fullscreen viewers). 'Idle' loops a
  // gentle breathing; WALK/SIT buttons toggle to those clips and back to Idle.
  const [anim, setAnim] = useState<'Idle' | 'Walk' | 'Sit'>('Idle');

  const { data, loading, refreshing, error, reload, refresh } = useLoad<HomeData>(async () => {
    const [profile, pet, appts] = await Promise.all([
      getProfile(user!.id),
      getPrimaryPet(),
      listAppointments(),
    ]);
    const now = Date.now();
    const nextAppt =
      appts.find((a) => a.status === 'scheduled' && new Date(a.scheduled_at).getTime() >= now) ?? null;
    // ponytail: full events fetch for one summary cell — a head-count query
    // isn't worth an api fn until this list grows.
    const events = pet ? await listCareEvents(pet.id) : [];
    const hasVaccines = events.some((e) => e.type === 'vaccine');
    return { profile, pet, nextAppt, hasVaccines };
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const firstName = data?.profile?.full_name?.trim().split(/\s+/)[0] || 'there';
  const pet = data?.pet ?? null;
  const nextAppt = data?.nextAppt ?? null;

  return (
    <Screen
      scrollEnabled={!scrollLock}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      {/* greeting */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 6 }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 28, lineHeight: 31, color: colors.ink }}>
            {greeting()},{'\n'}
            {firstName}
            {pet ? ` & ${pet.name}` : ''}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 9, lineHeight: 18 }}>
            We're here for every step of your pet's wellness.
          </Text>
        </View>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center' }}>
          {data?.profile?.avatar_url ? (
            <Image source={{ uri: data.profile.avatar_url }} style={{ width: 46, height: 46, borderRadius: 23 }} />
          ) : (
            <Text style={{ fontFamily: fonts.serif, fontSize: 17, color: colors.goldDeep }}>
              {firstName[0]?.toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      {/* pet hero: photo card by default; dogs get a chip that swaps in the interactive 3D model */}
      {pet && show3D && petModelAvailable(pet.species) ? (
        <View style={{ marginTop: 18, borderRadius: 24, overflow: 'hidden', height: 234, backgroundColor: colors.cardAlt, borderWidth: 1, borderColor: colors.border }}>
          {/* WebView owns drag gestures (360° orbit) — navigation lives on the pill below */}
          <PetModel3D species={pet.species} anim={anim} onTouchLock={setScrollLock} style={{ position: 'absolute', inset: 0 }} />
          <View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, bottom: 16 }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }}>{pet.name}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 2 }}>
              {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ')}
            </Text>
            <Pressable
              onPress={() => router.push(`/pet/${pet.id}`)}
              style={{ marginTop: 10, alignSelf: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.gold, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 30 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.3, color: colors.goldDeep }}>VIEW PROFILE</Text>
            </Pressable>
          </View>
          <View style={{ position: 'absolute', top: 14, right: 14, gap: 8, alignItems: 'flex-end' }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <CtrlPill label={anim === 'Walk' ? 'STOP' : 'WALK'} active={anim === 'Walk'} onPress={() => setAnim((a) => (a === 'Walk' ? 'Idle' : 'Walk'))} />
              <CtrlPill label={anim === 'Sit' ? 'STAND' : 'SIT'} active={anim === 'Sit'} onPress={() => setAnim((a) => (a === 'Sit' ? 'Idle' : 'Sit'))} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <CtrlPill label="EXPAND" onPress={() => setFullscreen3D(true)} />
              <CtrlPill label="PHOTO" onPress={() => { setShow3D(false); setScrollLock(false); setAnim('Idle'); }} />
            </View>
          </View>
        </View>
      ) : pet ? (
        <Pressable
          onPress={() => router.push(`/pet/${pet.id}`)}
          style={{ marginTop: 18, borderRadius: 24, overflow: 'hidden', height: 234, backgroundColor: colors.cardAlt }}>
          {pet.photo_url || placeholderImage[pet.species] ? (
            <>
              {/* blurred cover copy fills the card so the contained photo has no empty bars */}
              <Image
                source={pet.photo_url ? { uri: pet.photo_url } : placeholderImage[pet.species]}
                style={{ position: 'absolute', width: '100%', height: '100%' }}
                contentFit="cover"
                blurRadius={18}
              />
              <Image
                source={pet.photo_url ? { uri: pet.photo_url } : placeholderImage[pet.species]}
                style={{ position: 'absolute', width: '100%', height: '100%' }}
                contentFit="contain"
              />
            </>
          ) : (
            <View style={{ position: 'absolute', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
              <Paw size={64} color={colors.sand} />
            </View>
          )}
          {/* no scrim — text stays legible via shadow so the photo keeps its colors */}
          <View style={{ position: 'absolute', left: 20, right: 20, bottom: 18 }}>
            <Text style={{ fontFamily: fonts.serif, fontSize: 34, color: '#fff', textShadowColor: 'rgba(20,18,12,0.75)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 8 }}>{pet.name}</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: 'rgba(255,255,255,0.95)', marginTop: 4, textShadowColor: 'rgba(20,18,12,0.75)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 6 }}>
              {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ')}
            </Text>
            <View style={{ marginTop: 12, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(20,18,12,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', paddingVertical: 9, paddingHorizontal: 16, borderRadius: 30 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.3, color: colors.cream }}>VIEW PROFILE</Text>
            </View>
          </View>
          {petModelAvailable(pet.species) ? (
            <Pressable
              onPress={() => setShow3D(true)}
              hitSlop={8}
              style={{ position: 'absolute', top: 14, right: 14, backgroundColor: 'rgba(20,18,12,0.5)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 30 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.3, color: colors.cream }}>3D</Text>
            </Pressable>
          ) : null}
        </Pressable>
      ) : (
        <Pressable onPress={() => router.push('/pet/new')} style={{ marginTop: 18 }}>
          <Card style={{ alignItems: 'center', paddingVertical: 30, gap: 10 }}>
            <IconChip size={56} rounded={18}><Paw size={28} color={colors.gold} /></IconChip>
            <Text style={{ fontFamily: fonts.serif, fontSize: 21, color: colors.ink }}>Add your pet</Text>
            <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, textAlign: 'center' }}>
              Set up a profile to see their care at a glance.
            </Text>
          </Card>
        </Pressable>
      )}

      {/* fullscreen 3D viewer: pinch-zoom/pan enabled, own WebView instance (GLB comes from HTTP cache) */}
      {pet ? (
        <Modal visible={fullscreen3D} animationType="slide" onRequestClose={() => setFullscreen3D(false)}>
          <View style={{ flex: 1, backgroundColor: colors.cardAlt }}>
            <PetModel3D species={pet.species} interactive anim={anim} style={{ position: 'absolute', inset: 0 }} />
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 20, right: 20, bottom: 40 }}>
              <Text style={{ fontFamily: fonts.serif, fontSize: 30, color: colors.ink }}>{pet.name}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 2 }}>
                Drag to rotate • pinch to zoom
              </Text>
            </View>
            <View style={{ position: 'absolute', top: 64, left: 20, flexDirection: 'row', gap: 8 }}>
              <CtrlPill label={anim === 'Walk' ? 'STOP' : 'WALK'} active={anim === 'Walk'} onPress={() => setAnim((a) => (a === 'Walk' ? 'Idle' : 'Walk'))} />
              <CtrlPill label={anim === 'Sit' ? 'STAND' : 'SIT'} active={anim === 'Sit'} onPress={() => setAnim((a) => (a === 'Sit' ? 'Idle' : 'Sit'))} />
            </View>
            <Pressable
              onPress={() => setFullscreen3D(false)}
              hitSlop={8}
              style={{ position: 'absolute', top: 64, right: 20, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.gold, paddingVertical: 9, paddingHorizontal: 16, borderRadius: 30 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.3, color: colors.goldDeep }}>CLOSE</Text>
            </Pressable>
          </View>
        </Modal>
      ) : null}

      {/* upcoming visit */}
      <Card style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink }}>Upcoming</Text>
          <CalendarPlus size={19} color={colors.gold} strokeWidth={1.7} />
        </View>
        {nextAppt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 14, backgroundColor: colors.field, borderWidth: 1, borderColor: colors.borderAlt, borderRadius: radius.lg, padding: 12 }}>
            <IconChip><House size={19} color={colors.gold} strokeWidth={1.7} /></IconChip>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink }}>{nextAppt.service_name}</Text>
              <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted, marginTop: 3 }}>{formatApptDateTime(nextAppt.scheduled_at)}</Text>
              {nextAppt.vet_name ? <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted }}>with {nextAppt.vet_name}</Text> : null}
            </View>
            <Badge label="Scheduled" tone="scheduled" />
          </View>
        ) : (
          <Text style={{ fontFamily: fonts.sans, fontSize: 12.5, color: colors.muted, marginTop: 12 }}>
            No upcoming visits. Book one below.
          </Text>
        )}
      </Card>

      {/* care summary */}
      {pet ? (
        <Card style={{ marginTop: 14 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 19, color: colors.ink, marginBottom: 14 }}>Care Summary</Text>
          <View style={{ flexDirection: 'row' }}>
            <SummaryCell value={data?.hasVaccines ? 'Current' : '—'} label="Vaccines" />
            <SummaryCell value="Excellent" label="Health" />
            <SummaryCell value={nextAppt ? formatLongDate(nextAppt.scheduled_at).split(',')[0] : '—'} label="Next Visit" />
            {/* ponytail: wellness score is post-MVP analytics — shown static, not computed */}
            <SummaryCell value="96%" label="Wellness" last />
          </View>
        </Card>
      ) : null}

      {/* quick actions */}
      <View style={{ flexDirection: 'row', gap: 11, marginTop: 14 }}>
        <QuickAction label={'Book\nAppointment'} onPress={() => router.push('/(tabs)/appointments')}>
          <CalendarPlus size={21} color={colors.gold} strokeWidth={1.6} />
        </QuickAction>
        <QuickAction
          label={'Consultation\nCall'}
          onPress={() => Alert.alert('Consultation Call', 'Video & voice calls are coming soon. For now, message your care team.')}>
          <Phone size={21} color={colors.gold} strokeWidth={1.6} />
        </QuickAction>
        <QuickAction label={'Health\nRecords'} onPress={() => router.push('/(tabs)/pets')}>
          <FileText size={21} color={colors.gold} strokeWidth={1.6} />
        </QuickAction>
      </View>
    </Screen>
  );
}

// Small gold-outline pill for the 3D card/fullscreen controls; fills gold when active.
function CtrlPill({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      style={{ backgroundColor: active ? colors.gold : colors.card, borderWidth: 1, borderColor: colors.gold, paddingVertical: 7, paddingHorizontal: 12, borderRadius: 30 }}>
      <Text style={{ fontFamily: fonts.sansBold, fontSize: 10, letterSpacing: 1.3, color: active ? colors.card : colors.goldDeep }}>{label}</Text>
    </Pressable>
  );
}

function SummaryCell({ value, label, last }: { value: string; label: string; last?: boolean }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', borderRightWidth: last ? 0 : 1, borderRightColor: colors.borderAlt, paddingHorizontal: 2 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={{ fontFamily: fonts.sans, fontSize: 9.5, color: colors.muted2, marginTop: 4 }}>{label}</Text>
    </View>
  );
}

function QuickAction({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable
      onPress={onPress}
      style={{ flex: 1, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.xl, paddingVertical: 16, paddingHorizontal: 6, alignItems: 'center', gap: 10 }}>
      <IconChip><>{children}</></IconChip>
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11, color: colors.ink, textAlign: 'center', lineHeight: 14 }}>{label}</Text>
    </Pressable>
  );
}
