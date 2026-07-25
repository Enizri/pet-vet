import { PetFormScreen } from '@/components/pet-form/PetFormScreen';

// Static route, so it wins over pet/[id] — /pet/new is create, not "the pet
// whose id is 'new'".
export default function NewPet() {
  return <PetFormScreen id="new" isNew />;
}
