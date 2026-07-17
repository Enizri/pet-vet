import { useLocalSearchParams, useRouter } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Loading } from '@/components/ui/Loading';
import { PetPhotoPicker } from '@/components/pet-form/PetPhotoPicker';
import { PillRow } from '@/components/pet-form/PillRow';
import { usePetForm } from '@/hooks/usePetForm';
import { ChevronLeft } from '@/lib/icons';
import { useResponsive } from '@/lib/responsive';
import { colors, fonts, radius } from '@/lib/theme';

export default function PetForm() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const { isDesktop } = useResponsive();
  const { loading, saving, makingPrimary, uploading, isPrimary, form, setField, pickPhoto, save, makePrimary } =
    usePetForm(id, isNew);

  if (loading) return <Loading />;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <View style={{ flex: 1, width: '100%', maxWidth: isDesktop ? 640 : undefined, alignSelf: 'center' }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: 16,
              paddingTop: isDesktop ? 10 : 0,
              paddingBottom: 8,
            }}
          >
            <Pressable onPress={() => router.back()} hitSlop={8}>
              <ChevronLeft size={24} color={colors.ink} strokeWidth={1.8} />
            </Pressable>
            <Text
              style={{
                flex: 1,
                textAlign: 'center',
                fontFamily: fonts.serif,
                fontSize: 20,
                color: colors.ink,
              }}
            >
              {isNew ? 'New Pet' : form.name || 'Pet'}
            </Text>
            <View style={{ width: 24 }} />
          </View>

          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView
              contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <PetPhotoPicker photoUrl={form.photoUrl} uploading={uploading} onPress={pickPhoto} />

              <View style={{ gap: 14 }}>
                <Field label="Name" value={form.name} onChangeText={(t) => setField('name', t)} placeholder="Luna" />
                <PillRow
                  label="Species"
                  options={['Dog', 'Cat', 'Other']}
                  value={form.species}
                  onChange={(v) => setField('species', v)}
                />
                <Field
                  label="Breed"
                  value={form.breed}
                  onChangeText={(t) => setField('breed', t)}
                  placeholder="Golden Retriever"
                />
                <PillRow
                  label="Sex"
                  options={['Female', 'Male']}
                  value={form.sex}
                  onChange={(v) => setField('sex', v)}
                />

                <Pressable
                  onPress={() => setField('spayed', !form.spayed)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: colors.card,
                    borderWidth: 1,
                    borderColor: colors.border,
                    borderRadius: radius.md,
                    paddingHorizontal: 14,
                    paddingVertical: 14,
                  }}
                >
                  <Text style={{ fontFamily: fonts.sansMed, fontSize: 13.5, color: colors.ink }}>
                    {form.sex === 'Male' ? 'Neutered' : 'Spayed'}
                  </Text>
                  <View
                    style={{
                      width: 22,
                      height: 22,
                      borderRadius: 6,
                      backgroundColor: form.spayed ? colors.forest : 'transparent',
                      borderWidth: 1.5,
                      borderColor: form.spayed ? colors.forest : colors.borderSoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {form.spayed ? (
                      <Text style={{ color: colors.cream, fontSize: 13, fontFamily: fonts.sansBold }}>✓</Text>
                    ) : null}
                  </View>
                </Pressable>

                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Age (years)"
                      value={form.age}
                      onChangeText={(t) => setField('age', t)}
                      keyboardType="numeric"
                      placeholder="3"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Weight (lbs)"
                      value={form.weight}
                      onChangeText={(t) => setField('weight', t)}
                      keyboardType="numeric"
                      placeholder="62"
                    />
                  </View>
                </View>

                <Field
                  label="Allergies (comma-separated)"
                  value={form.allergies}
                  onChangeText={(t) => setField('allergies', t)}
                  placeholder="Chicken, Pollen"
                />
                <Field
                  label="Medical notes"
                  value={form.notes}
                  onChangeText={(t) => setField('notes', t)}
                  placeholder="Anything your care team should know"
                  multiline
                  style={{ minHeight: 84, textAlignVertical: 'top' }}
                />
              </View>

              <Button
                label={isNew ? 'Add Pet' : 'Save Changes'}
                onPress={save}
                loading={saving}
                style={{ marginTop: 22 }}
              />
              {!isNew && !isPrimary ? (
                <Button
                  label="Make Primary Pet"
                  variant="secondary"
                  onPress={makePrimary}
                  loading={makingPrimary}
                  style={{ marginTop: 12 }}
                />
              ) : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      </SafeAreaView>
    </View>
  );
}
