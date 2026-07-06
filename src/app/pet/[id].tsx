import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { createPet, getPet, listPets, setPrimaryPet, updatePet, uploadPetPhoto } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { Loading } from '../../components/Loading';
import { Camera, ChevronLeft, Paw } from '../../lib/icons';
import { colors, fonts, radius } from '../../lib/theme';
import type { Pet } from '../../lib/types';

export default function PetForm() {
  const router = useRouter();
  const { user } = useAuth();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';

  const [loading, setLoading] = useState(!isNew);
  const [isFirst, setIsFirst] = useState(false);
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [makingPrimary, setMakingPrimary] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Dog');
  const [breed, setBreed] = useState('');
  const [sex, setSex] = useState<string>('Female');
  const [spayed, setSpayed] = useState(true);
  const [age, setAge] = useState('');
  const [weight, setWeight] = useState('');
  const [allergies, setAllergies] = useState('');
  const [notes, setNotes] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  // Seeded age/birthdate pair — keeps the exact stored birthdate when the
  // Age field is left untouched (the age→birthdate roundtrip is lossy).
  const initial = useRef<{ age: string; birthdate: string | null } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        if (isNew) {
          const pets = await listPets();
          setIsFirst(pets.length === 0);
          return;
        }
        const p = await getPet(id);
        if (p) seed(p);
      } catch (e: any) {
        Alert.alert('Could not load', e?.message ?? String(e));
        router.back();
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  function seed(p: Pet) {
    setName(p.name);
    setIsPrimary(p.is_primary);
    setSpecies(p.species);
    setBreed(p.breed ?? '');
    setSex(p.sex ?? 'Female');
    setSpayed(!!p.spayed);
    const seededAge = p.birthdate ? String(Math.max(0, new Date().getFullYear() - new Date(p.birthdate).getFullYear())) : '';
    initial.current = { age: seededAge, birthdate: p.birthdate };
    setAge(seededAge);
    setWeight(p.weight_lbs != null ? String(p.weight_lbs) : '');
    setAllergies(p.allergies.join(', '));
    setNotes(p.medical_notes ?? '');
    setPhotoUrl(p.photo_url);
  }

  async function pickPhoto() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Allow photo access to add a picture.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });
    if (res.canceled || !res.assets[0]?.base64) return;
    const asset = res.assets[0];
    const ext = asset.uri.split('.').pop()?.toLowerCase() === 'png' ? 'png' : 'jpg';
    setUploading(true);
    try {
      const url = await uploadPetPhoto(user!.id, asset.base64!, ext);
      setPhotoUrl(url);
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message ?? String(e));
    } finally {
      setUploading(false);
    }
  }

  async function makePrimary() {
    setMakingPrimary(true);
    try {
      await setPrimaryPet(id);
      setIsPrimary(true);
    } catch (e: any) {
      Alert.alert('Could not update', e?.message ?? String(e));
    } finally {
      setMakingPrimary(false);
    }
  }

  async function save() {
    if (!name.trim()) {
      Alert.alert('Name required', "Please enter your pet's name.");
      return;
    }
    // ponytail: age-as-input is inherently lossy; real fix is a birthdate picker.
    const ageNum = parseFloat(age);
    const birthdate =
      initial.current && age === initial.current.age
        ? initial.current.birthdate // Age untouched — keep the exact stored date
        : !isNaN(ageNum) && ageNum > 0
          ? new Date(Date.now() - ageNum * 365.25 * 86400000).toISOString().slice(0, 10)
          : null;
    const payload = {
      name: name.trim(),
      species,
      breed: breed.trim() || null,
      sex,
      spayed,
      birthdate,
      weight_lbs: weight ? parseFloat(weight) : null,
      allergies: allergies.split(',').map((s) => s.trim()).filter(Boolean),
      medical_notes: notes.trim() || null,
      photo_url: photoUrl,
    };
    setSaving(true);
    try {
      if (isNew) await createPet({ ...payload, is_primary: isFirst });
      else await updatePet(id, payload);
      router.back();
    } catch (e: any) {
      Alert.alert('Could not save', e?.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
          <Pressable onPress={() => router.back()} hitSlop={8}><ChevronLeft size={24} color={colors.ink} strokeWidth={1.8} /></Pressable>
          <Text style={{ flex: 1, textAlign: 'center', fontFamily: fonts.serif, fontSize: 20, color: colors.ink }}>
            {isNew ? 'New Pet' : name || 'Pet'}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 40 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            {/* photo */}
            <Pressable onPress={pickPhoto} style={{ alignSelf: 'center', marginBottom: 22 }}>
              <View style={{ width: 104, height: 104, borderRadius: 28, backgroundColor: colors.cardAlt, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {photoUrl ? <Image source={{ uri: photoUrl }} style={{ width: 104, height: 104 }} contentFit="cover" /> : <Paw size={40} color={colors.sand} />}
                {uploading ? (
                  <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(20,18,12,0.4)', alignItems: 'center', justifyContent: 'center' }}>
                    <ActivityIndicator color={colors.cream} />
                  </View>
                ) : null}
              </View>
              <View style={{ position: 'absolute', right: -4, bottom: -4, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.forest, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: colors.bg }}>
                <Camera size={17} color={colors.cream} strokeWidth={1.7} />
              </View>
            </Pressable>

            <View style={{ gap: 14 }}>
              <Field label="Name" value={name} onChangeText={setName} placeholder="Luna" />
              <PillRow label="Species" options={['Dog', 'Cat', 'Other']} value={species} onChange={setSpecies} />
              <Field label="Breed" value={breed} onChangeText={setBreed} placeholder="Golden Retriever" />
              <PillRow label="Sex" options={['Female', 'Male']} value={sex} onChange={setSex} />

              <Pressable onPress={() => setSpayed((v) => !v)} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 14 }}>
                <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.ink }}>{sex === 'Male' ? 'Neutered' : 'Spayed'}</Text>
                <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: spayed ? colors.forest : 'transparent', borderWidth: 1.5, borderColor: spayed ? colors.forest : colors.borderSoft, alignItems: 'center', justifyContent: 'center' }}>
                  {spayed ? <Text style={{ color: colors.cream, fontSize: 13, fontFamily: fonts.sansBold }}>✓</Text> : null}
                </View>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 12 }}>
                <View style={{ flex: 1 }}><Field label="Age (years)" value={age} onChangeText={setAge} keyboardType="numeric" placeholder="3" /></View>
                <View style={{ flex: 1 }}><Field label="Weight (lbs)" value={weight} onChangeText={setWeight} keyboardType="numeric" placeholder="62" /></View>
              </View>

              <Field label="Allergies (comma-separated)" value={allergies} onChangeText={setAllergies} placeholder="Chicken, Pollen" />
              <Field label="Medical notes" value={notes} onChangeText={setNotes} placeholder="Anything your care team should know" multiline style={{ minHeight: 84, textAlignVertical: 'top' }} />
            </View>

            <Button label={isNew ? 'Add Pet' : 'Save Changes'} onPress={save} loading={saving} style={{ marginTop: 22 }} />
            {!isNew && !isPrimary ? (
              <Button label="Make Primary Pet" variant="secondary" onPress={makePrimary} loading={makingPrimary} style={{ marginTop: 12 }} />
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function PillRow({ label, options, value, onChange }: { label: string; options: string[]; value: string; onChange: (v: string) => void }) {
  return (
    <View>
      <Text style={{ fontFamily: fonts.sansMed, fontSize: 11.5, color: colors.muted, marginBottom: 7 }}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {options.map((o) => {
          const on = value === o;
          return (
            <Pressable key={o} onPress={() => onChange(o)} style={{ flex: 1, paddingVertical: 13, borderRadius: radius.md, alignItems: 'center', backgroundColor: on ? colors.forest : colors.card, borderWidth: 1, borderColor: on ? colors.forest : colors.border }}>
              <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: on ? colors.cream : colors.ink }}>{o}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
