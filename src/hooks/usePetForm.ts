import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { createPet, getPet, listPets, setPrimaryPet, updatePet } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { errorMessage } from '@/lib/errors';
import { t } from '@/lib/i18n';
import { pickAndUploadPetPhoto } from '@/lib/photos';
import type { Pet } from '@/lib/types';

export type PetFormState = {
  name: string;
  species: string;
  breed: string;
  sex: string;
  spayed: boolean;
  age: string;
  weight: string;
  allergies: string;
  notes: string;
  photoUrls: string[]; // gallery order; first = cover
};

const EMPTY: PetFormState = {
  name: '',
  species: 'Dog',
  breed: '',
  sex: 'Female',
  spayed: true,
  age: '',
  weight: '',
  allergies: '',
  notes: '',
  photoUrls: [],
};

// Owns all state and mutations for the create/edit pet form. Loading is manual
// (not useLoad) on purpose: refetch-on-focus would clobber in-progress edits.
export function usePetForm(id: string, isNew: boolean) {
  const router = useRouter();
  const { user } = useAuth();

  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [makingPrimary, setMakingPrimary] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [isFirst, setIsFirst] = useState(false);
  const [isPrimary, setIsPrimary] = useState(false);
  const [form, setForm] = useState<PetFormState>(EMPTY);
  // Seeded age/birthdate pair — keeps the exact stored birthdate when the Age
  // field is left untouched (the age→birthdate roundtrip is lossy).
  const initial = useRef<{ age: string; birthdate: string | null } | null>(null);

  function setField<K extends keyof PetFormState>(key: K, value: PetFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function seed(p: Pet) {
    setIsPrimary(p.is_primary);
    const seededAge = p.birthdate
      ? String(Math.max(0, new Date().getFullYear() - new Date(p.birthdate).getFullYear()))
      : '';
    initial.current = { age: seededAge, birthdate: p.birthdate };
    setForm({
      name: p.name,
      species: p.species,
      breed: p.breed ?? '',
      sex: p.sex ?? 'Female',
      spayed: !!p.spayed,
      age: seededAge,
      weight: p.weight_lbs != null ? String(p.weight_lbs) : '',
      allergies: p.allergies.join(', '),
      notes: p.medical_notes ?? '',
      photoUrls: p.photo_urls?.length ? p.photo_urls : p.photo_url ? [p.photo_url] : [],
    });
  }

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
      } catch (e) {
        Alert.alert(t('errors.loadFailTitle'), errorMessage(e));
        router.back();
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function pickPhoto() {
    setUploading(true);
    try {
      const result = await pickAndUploadPetPhoto(user!.id);
      if (result.status === 'denied') {
        Alert.alert(t('errors.photoPermTitle'), t('errors.photoPermBody'));
      } else if (result.status === 'success') {
        setForm((prev) => ({ ...prev, photoUrls: [...prev.photoUrls, result.url] }));
      }
    } catch (e) {
      Alert.alert(t('errors.uploadFailTitle'), errorMessage(e));
    } finally {
      setUploading(false);
    }
  }

  function removePhoto(index: number) {
    setForm((prev) => ({ ...prev, photoUrls: prev.photoUrls.filter((_, i) => i !== index) }));
  }

  async function makePrimary() {
    setMakingPrimary(true);
    try {
      await setPrimaryPet(id);
      setIsPrimary(true);
    } catch (e) {
      Alert.alert(t('errors.updateFailTitle'), errorMessage(e));
    } finally {
      setMakingPrimary(false);
    }
  }

  async function save() {
    if (!form.name.trim()) {
      Alert.alert(t('account.nameRequiredTitle'), t('errors.petNameRequiredBody'));
      return;
    }
    // ponytail: age-as-input is inherently lossy; real fix is a birthdate picker.
    const ageNum = parseFloat(form.age);
    const birthdate =
      initial.current && form.age === initial.current.age
        ? initial.current.birthdate // Age untouched — keep the exact stored date
        : !isNaN(ageNum) && ageNum > 0
          ? new Date(Date.now() - ageNum * 365.25 * 86400000).toISOString().slice(0, 10)
          : null;
    const payload = {
      name: form.name.trim(),
      species: form.species,
      breed: form.breed.trim() || null,
      sex: form.sex,
      spayed: form.spayed,
      birthdate,
      weight_lbs: form.weight ? parseFloat(form.weight) : null,
      allergies: form.allergies
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      medical_notes: form.notes.trim() || null,
      photo_urls: form.photoUrls,
      photo_url: form.photoUrls[0] ?? null, // cover for list/avatar readers
    };
    setSaving(true);
    try {
      if (isNew) await createPet({ ...payload, is_primary: isFirst });
      else await updatePet(id, payload);
      router.back();
    } catch (e) {
      Alert.alert(t('account.saveFailTitle'), errorMessage(e));
    } finally {
      setSaving(false);
    }
  }

  return {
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
  };
}
