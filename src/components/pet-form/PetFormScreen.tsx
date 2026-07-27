import { useRouter } from 'expo-router';
import { KeyboardAvoidingView, Pressable, Text, View } from 'react-native';
// ScrollView from gesture-handler (not react-native): the root stack's back
// swipe uses gestureResponseDistance: full width, so its pan handler spans the
// whole screen. A plain RN ScrollView doesn't register with gesture-handler, so
// the pan wins every drag and vertical scroll dies. The GH ScrollView lets the
// two coordinate — vertical → scroll, horizontal → back.
import { ScrollView } from 'react-native-gesture-handler';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { ScreenBackground } from '@/components/ui/ScreenBackground';
import { SkeletonBlocks } from '@/components/ui/Skeleton';
import { StackHeader } from '@/components/ui/ScreenHeader';
import { PetPhotoPicker } from '@/components/pet-form/PetPhotoPicker';
import { PillRow } from '@/components/pet-form/PillRow';
import { usePetForm } from '@/hooks/usePetForm';
import { t, useLang } from '@/lib/i18n';
import { SEX_OPTIONS, SPECIES_OPTIONS } from '@/lib/petLabels';
import { colors, fonts, radius } from '@/lib/theme';

// The add/edit form. Two routes render it: pet/new (create) and
// pet/[id]/edit (update). The read-only profile lives at pet/[id].
export function PetFormScreen({ id, isNew }: { id: string; isNew: boolean }) {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const router = useRouter();
  const {
    loading,
    saving,
    makingPrimary,
    uploading,
    isPrimary,
    form,
    setField,
    pickPhoto,
    removePhoto,
    save,
    makePrimary,
  } = usePetForm(id, isNew);

  // Real chrome, skeleton fields — photo strip, then the form rows.
  if (loading)
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        <ScreenBackground />
        <SafeAreaView edges={['top']} style={{ flex: 1 }}>
          <StackHeader
            title={isNew ? t('petDetail.newPetTitle') : form.name || t('petDetail.petFallback')}
            onBack={() => router.back()}
          />
          <View style={{ padding: 20, gap: 12 }}>
            <SkeletonBlocks shapes={[110, 56, 56, 56, 56]} />
          </View>
        </SafeAreaView>
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScreenBackground />
      <SafeAreaView edges={['top']} style={{ flex: 1 }}>
        <StackHeader
          title={isNew ? t('petDetail.newPetTitle') : form.name || t('petDetail.petFallback')}
          onBack={() => router.back()}
        />

        {/* Android edge-to-edge never resizes the window, so 'padding' on both. */}
        <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
          <ScrollView
            contentContainerStyle={{ padding: 20, paddingBottom: 40 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <PetPhotoPicker photoUrls={form.photoUrls} uploading={uploading} onAdd={pickPhoto} onRemove={removePhoto} />

            <View style={{ gap: 14 }}>
              <Field
                label={t('petDetail.nameLabel')}
                value={form.name}
                onChangeText={(t) => setField('name', t)}
                placeholder={t('petDetail.namePlaceholder')}
              />
              <PillRow
                label={t('petDetail.speciesLabel')}
                options={SPECIES_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                value={form.species}
                onChange={(v) => setField('species', v)}
              />
              <Field
                label={t('petDetail.breedLabel')}
                value={form.breed}
                onChangeText={(t) => setField('breed', t)}
                placeholder={t('petDetail.breedPlaceholder')}
              />
              <PillRow
                label={t('petDetail.sexLabel')}
                options={SEX_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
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
                  {form.sex === 'Male' ? t('petDetail.neutered') : t('petDetail.spayed')}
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
                    label={t('petDetail.ageLabel')}
                    value={form.age}
                    onChangeText={(t) => setField('age', t)}
                    keyboardType="numeric"
                    placeholder="3"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Field
                    label={t('petDetail.weightLabel')}
                    value={form.weight}
                    onChangeText={(t) => setField('weight', t)}
                    keyboardType="numeric"
                    placeholder="62"
                  />
                </View>
              </View>

              <Field
                label={t('petDetail.allergiesLabel')}
                value={form.allergies}
                onChangeText={(t) => setField('allergies', t)}
                placeholder={t('petDetail.allergiesPlaceholder')}
              />
              <Field
                label={t('petDetail.notesLabel')}
                value={form.notes}
                onChangeText={(t) => setField('notes', t)}
                placeholder={t('petDetail.notesPlaceholder')}
                multiline
                style={{ minHeight: 84, textAlignVertical: 'top' }}
              />
            </View>

            <Button
              label={isNew ? t('petDetail.addPet') : t('petDetail.saveChanges')}
              onPress={save}
              loading={saving}
              style={{ marginTop: 22 }}
            />
            {!isNew && !isPrimary ? (
              <Button
                label={t('petDetail.makePrimary')}
                variant="secondary"
                onPress={makePrimary}
                loading={makingPrimary}
                style={{ marginTop: 12 }}
              />
            ) : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}
