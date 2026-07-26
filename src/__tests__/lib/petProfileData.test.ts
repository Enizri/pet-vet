import { getPet, listAppointments, listCareEvents } from '@/lib/api';
import { cachedPetProfile, loadPetProfile, prefetchPetProfile } from '@/lib/petProfileData';

jest.mock('@/lib/api', () => ({
  getPet: jest.fn(),
  listCareEvents: jest.fn(),
  listAppointments: jest.fn(),
}));

const mockGetPet = getPet as jest.MockedFunction<typeof getPet>;
const mockCareEvents = listCareEvents as jest.MockedFunction<typeof listCareEvents>;
const mockAppointments = listAppointments as jest.MockedFunction<typeof listAppointments>;

beforeEach(() => {
  jest.clearAllMocks();
  jest.useRealTimers();
  mockGetPet.mockResolvedValue({ id: 'pet-1' } as never);
  mockCareEvents.mockResolvedValue([]);
  mockAppointments.mockResolvedValue([]);
});

test('the prefetch is what the screen consumes, once', async () => {
  prefetchPetProfile('pet-1');
  await loadPetProfile('pet-1');
  expect(mockGetPet).toHaveBeenCalledTimes(1);

  // A refocus (back from Edit) has to be a real refetch, not the settled promise.
  await loadPetProfile('pet-1');
  expect(mockGetPet).toHaveBeenCalledTimes(2);
});

test('a press that never became a tap goes stale', async () => {
  jest.useFakeTimers().setSystemTime(new Date('2026-07-25T12:00:00'));
  prefetchPetProfile('pet-1');
  jest.setSystemTime(new Date('2026-07-25T12:00:11')); // > STALE_MS
  jest.useRealTimers();

  await loadPetProfile('pet-1');
  expect(mockGetPet).toHaveBeenCalledTimes(2); // prefetch + a fresh load
});

test('a failed prefetch is not cached', async () => {
  mockGetPet.mockRejectedValueOnce(new Error('offline'));
  await expect(prefetchPetProfile('pet-1')).rejects.toThrow('offline');

  await expect(loadPetProfile('pet-1')).resolves.toMatchObject({ pet: { id: 'pet-1' } });
  expect(mockGetPet).toHaveBeenCalledTimes(2);
});

// What the profile's first commit reads. If this goes back to null the page
// mounts on placeholders and swaps them mid-transition — the stutter.
test('an answered prefetch is readable synchronously', async () => {
  mockGetPet.mockResolvedValue({ id: 'pet-sync' } as never);
  expect(cachedPetProfile('pet-sync')).toBeNull();

  await prefetchPetProfile('pet-sync');
  expect(cachedPetProfile('pet-sync')).toMatchObject({ pet: { id: 'pet-sync' } });
});

test('appointments are scoped to the pet', async () => {
  mockAppointments.mockResolvedValue([
    { id: 'a', pet_id: 'pet-1' },
    { id: 'b', pet_id: 'pet-2' },
  ] as never);
  const data = await loadPetProfile('pet-1');
  expect(data.appts.map((a) => a.id)).toEqual(['a']);
});
