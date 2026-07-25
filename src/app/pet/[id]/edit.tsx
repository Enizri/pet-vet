import { useLocalSearchParams } from 'expo-router';
import { PetFormScreen } from '@/components/pet-form/PetFormScreen';

// Reached from the pencil on the pet profile (pet/[id]).
export default function EditPet() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PetFormScreen id={id} isNew={false} />;
}
