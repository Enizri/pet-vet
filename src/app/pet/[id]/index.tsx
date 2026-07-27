import { useLocalSearchParams, useRouter } from 'expo-router';
import { PetProfileView } from '@/components/pets/PetProfileView';
import { useLang } from '@/lib/i18n';

export default function PetProfile() {
  useLang(); // stack screen — outside the tab pager's lang subscription
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  // warmup: this screen arrives under the open-morph sheet — hold the
  // skeleton until it lands, then stream the body in.
  return <PetProfileView id={id} onBack={() => router.back()} warmup />;
}
