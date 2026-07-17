import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, RefreshControl, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SectionTitle } from '@/components/ui/SectionTitle';
import { AccountSettings } from '@/components/more/AccountSettings';
import { EmptyPetState } from '@/components/pets/EmptyPetState';
import { listPets, updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { ChevronRight } from '@/lib/icons';
import { ageString } from '@/lib/format';
import { colors, fonts } from '@/lib/theme';
import type { Pet } from '@/lib/types';
import { useLoad } from '@/lib/useLoad';

export default function ClientMore() {
  const router = useRouter();
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [savingName, setSavingName] = useState(false);

  const { data, loading, refreshing, error, reload, refresh } = useLoad<Pet[]>(() => listPets());

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  const pets = data ?? [];

  async function onSaveName(name: string): Promise<boolean> {
    if (!user) return false;
    setSavingName(true);
    try {
      await updateProfile(user.id, { full_name: name.trim() });
      await refreshProfile();
      return true;
    } catch {
      Alert.alert('Could not save', 'Please try again.');
      return false;
    } finally {
      setSavingName(false);
    }
  }

  return (
    <Screen refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={colors.gold} />}>
      <ScreenHeader title="More" />

      <SectionTitle title="My Pets" action="ADD" onAction={() => router.push('/pet/new')} />
      <View style={{ gap: 10, marginTop: 12 }}>
        {pets.length === 0 ? (
          <EmptyPetState
            title="No pets yet"
            subtitle="Add your dog to start booking visits."
            onPress={() => router.push('/pet/new')}
          />
        ) : (
          pets.map((pet) => (
            <Pressable key={pet.id} onPress={() => router.push(`/pet/${pet.id}`)}>
              <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 13 }}>
                <Avatar uri={pet.photo_url} name={pet.name} size={44} rounded={14} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: fonts.sansBold, fontSize: 13.5, color: colors.ink }}>{pet.name}</Text>
                  <Text style={{ fontFamily: fonts.sans, fontSize: 10.5, color: colors.muted, marginTop: 2 }}>
                    {[pet.breed, ageString(pet.birthdate)].filter(Boolean).join(' • ') || pet.species}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.muted2} strokeWidth={1.6} />
              </Card>
            </Pressable>
          ))
        )}
      </View>

      <AccountSettings
        profileName={profile?.full_name ?? ''}
        email={user?.email}
        savingName={savingName}
        onSaveName={onSaveName}
        onSignOut={signOut}
      />
    </Screen>
  );
}
