import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { updateProfile } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { LogOut } from '@/lib/icons';
import { colors, fonts } from '@/lib/theme';

export default function VetMore() {
  const { user, profile, refreshProfile, signOut } = useAuth();
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [specialty, setSpecialty] = useState(profile?.specialty ?? '');
  const [clinic, setClinic] = useState(profile?.clinic_name ?? '');
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!user) return;
    setSaving(true);
    try {
      await updateProfile(user.id, {
        full_name: fullName.trim(),
        specialty: specialty.trim() || null,
        clinic_name: clinic.trim() || null,
      });
      await refreshProfile();
      Alert.alert('Saved', 'Your profile is updated.');
    } catch {
      Alert.alert('Could not save', 'Please try again.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <Screen>
      <ScreenHeader title="Profile" />

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 13 }}>
        <Avatar uri={profile?.avatar_url} name={profile?.full_name} size={54} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>
            {profile?.full_name || 'Veterinarian'}
          </Text>
          <Text style={{ fontFamily: fonts.sans, fontSize: 11.5, color: colors.muted, marginTop: 1 }}>
            {user?.email}
          </Text>
        </View>
      </Card>

      <Text style={{ fontFamily: fonts.sansBold, fontSize: 13, color: colors.ink, marginTop: 24, marginBottom: 12 }}>
        Public details
      </Text>
      <View style={{ gap: 14 }}>
        <Field label="Display name" value={fullName} onChangeText={setFullName} placeholder="Dr. Sophia Harper" />
        <Field label="Specialty" value={specialty} onChangeText={setSpecialty} placeholder="e.g. Internal medicine" />
        <Field label="Clinic" value={clinic} onChangeText={setClinic} placeholder="e.g. Preferred Paws Clinic" />
        <Button label="Save Profile" onPress={save} loading={saving} />
      </View>

      <Button label="Sign Out" variant="secondary" onPress={signOut} style={{ marginTop: 24 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: 16 }}>
        <LogOut size={13} color={colors.muted2} strokeWidth={1.7} />
        <Text style={{ fontFamily: fonts.sans, fontSize: 11, color: colors.muted2 }}>Preferred Paws • Vet</Text>
      </View>
    </Screen>
  );
}
