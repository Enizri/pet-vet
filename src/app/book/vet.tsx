import { router, useLocalSearchParams } from 'expo-router';
import { BookScreen } from '@/components/appointments/BookScreen';
import { VetPicker } from '@/components/appointments/VetPicker';
import { ErrorView } from '@/components/ui/ErrorView';
import { Loading } from '@/components/ui/Loading';
import { getProfile, listVets, type VetOption } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { t } from '@/lib/i18n';
import { useLoad } from '@/lib/useLoad';

// Wizard step 2: pick the veterinarian for the chosen visit type.
export default function BookVet() {
  // petId is set once the pet is known (home's pill, or the pet step); it rides
  // through to the last step, which books for that pet instead of the primary.
  const { visitType, petId, petName } = useLocalSearchParams<{
    visitType: string;
    petId?: string;
    petName?: string;
  }>();
  const { user } = useAuth();
  const { data, loading, error, reload } = useLoad<{ vets: VetOption[]; boundVetId: string | null }>(async () => {
    const [vets, profile] = await Promise.all([listVets(), user ? getProfile(user.id) : Promise.resolve(null)]);
    return { vets, boundVetId: profile?.selected_vet_id ?? null };
  });

  if (loading && !data) return <Loading />;
  if (error && !data) return <ErrorView message={error} onRetry={reload} />;

  // A client bound to a vet (arrived via that vet's invite) may only book with
  // them, so the picker is locked to that one vet. Organic clients keep the full
  // directory. ponytail: client-side lock for the MVP; a booking-time RLS check on
  // selected_vet_id is the upgrade path if it needs enforcing server-side.
  const allVets = data?.vets ?? [];
  const lockedVets = data?.boundVetId ? allVets.filter((v) => v.id === data.boundVetId) : allVets;
  const vets = lockedVets.length ? lockedVets : allVets;

  return (
    <BookScreen title={t('appts.chooseVet')} subtitle={petName ? t('appts.forPet', { name: petName }) : undefined}>
      <VetPicker
        vets={vets}
        selectedIdx={-1}
        onSelect={(i) =>
          router.push({
            pathname: '/book/service',
            params: { visitType, petId, petName, vetId: vets[i].id, vetName: vets[i].full_name ?? '' },
          })
        }
      />
    </BookScreen>
  );
}
