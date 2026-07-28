import { fireEvent, render, waitFor } from '@testing-library/react-native';
import Appointments from '@/screens/appointments';
import More from '@/screens/more';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// useLoad's focus-refetch needs a navigator; run the callback as a plain effect.
jest.mock('expo-router', () => ({
  useFocusEffect: (cb: () => void) => require('react').useEffect(cb, []),
  useRouter: () => ({ push: jest.fn(), navigate: jest.fn() }),
}));

// Chrome around the reminders list, stubbed — this test only cares about
// which rows RemindersList gets.
jest.mock('@/components/ui/Screen', () => {
  const { View } = require('react-native');
  return { Screen: ({ children }: { children: React.ReactNode }) => <View>{children}</View> };
});
jest.mock('@/components/ui/ScreenHeader', () => {
  const { View } = require('react-native');
  return { ScreenHeader: () => <View />, CircleButton: () => <View /> };
});
jest.mock('@/components/ui/LanguageToggle', () => {
  const { View } = require('react-native');
  return { LanguageToggle: () => <View /> };
});

jest.mock('@/lib/auth', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'x@y.z' }, signOut: jest.fn() }),
}));

const mockFuture = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

// Mutable so a test can empty the calendar — the cat only shows with nothing booked.
const mockAppts: unknown[] = [];

// Two pets so the switcher renders, with different care events each — the whole
// point of the switcher is that the row detail lines re-derive per pet.
const mockPets = [
  { id: 'p1', name: 'Rex', species: 'Dog', photo_urls: [], photo_url: null },
  { id: 'p2', name: 'Mochi', species: 'Cat', photo_urls: [], photo_url: null },
];

jest.mock('@/lib/api', () => ({
  listReminders: () => Promise.resolve([]),
  listPets: () => Promise.resolve(mockPets),
  // listCareEvents() with no pet id returns every pet's events — the More menu
  // filters per selected pet, so switching costs no refetch.
  listCareEvents: () =>
    Promise.resolve([
      { id: 'c1', pet_id: 'p1', type: 'vaccine', title: 'Rabies', occurred_at: '2026-03-02T09:00:00.000Z' },
      { id: 'c2', pet_id: 'p1', type: 'visit', title: 'Checkup', occurred_at: '2026-01-11T09:00:00.000Z' },
      { id: 'c3', pet_id: 'p2', type: 'vaccine', title: 'FVRCP', occurred_at: '2026-02-14T09:00:00.000Z' },
      { id: 'c4', pet_id: 'p2', type: 'vaccine', title: 'Rabies', occurred_at: '2026-02-14T09:00:00.000Z' },
      { id: 'c5', pet_id: 'p2', type: 'test', title: 'Bloods', occurred_at: '2026-01-02T09:00:00.000Z' },
    ]),
  getProfile: () => Promise.resolve({ id: 'u1', full_name: 'Test', role: 'client' }),
  listAppointments: () => Promise.resolve(mockAppts),
  setAppointmentStatus: jest.fn(),
  updateProfile: jest.fn(),
}));

const APPT = {
  id: 'a1',
  owner_id: 'u1',
  pet_id: 'p1',
  service_name: 'Nutrition Guidance',
  price: null,
  visit_type: 'Virtual',
  scheduled_at: mockFuture,
  vet_id: null,
  vet_name: 'Dr. Cohen',
  status: 'scheduled',
  notes: null,
  created_at: new Date().toISOString(),
};

beforeEach(() => {
  mockAppts.length = 0;
  mockAppts.push(APPT);
});

// The cat is a looping Lottie with its own timers; these tests only care which
// branch renders, so stub it to a tagged view. (Left unmocked it also leaks
// pending animation work into the next test.)
jest.mock('@/components/ui/CatEmptyState', () => {
  const { Text, View } = require('react-native');
  return {
    CatEmptyState: ({ caption }: { caption: string }) => (
      <View testID="cat-empty-state">
        <Text>{caption}</Text>
      </View>
    ),
  };
});

describe('Appointments / empty state', () => {
  // Two pets in the fixture, so the tab asks who the visit is for first — and
  // holds the cat back until it has been told.
  it('shows the cat when nothing is booked, once a pet is picked', async () => {
    mockAppts.length = 0;
    const screen = render(<Appointments />);
    await waitFor(() => expect(screen.getByText("Who's this visit for?")).toBeTruthy());
    expect(screen.queryByTestId('cat-empty-state')).toBeNull();

    fireEvent.press(screen.getByText('Rex'));
    expect(screen.getByTestId('cat-empty-state')).toBeTruthy();
    expect(screen.getByText('Nothing booked yet.')).toBeTruthy();
  });

  it('shows the booked visit instead of the cat', async () => {
    const screen = render(<Appointments />);
    await waitFor(() => expect(screen.getByText('Nutrition Guidance')).toBeTruthy());
    expect(screen.queryByTestId('cat-empty-state')).toBeNull();
  });
});

describe('More / reminders', () => {
  it('shows an upcoming appointment as a reminder row', async () => {
    const screen = render(<More />);
    await waitFor(() => expect(screen.getByText('Nutrition Guidance')).toBeTruthy());
    expect(screen.getByText('Virtual • Dr. Cohen')).toBeTruthy();
    // The cat moved to the Appointments tab — More never renders it now.
    expect(screen.queryByTestId('cat-empty-state')).toBeNull();
  });

  it('lists the medical-file sections with what each one holds', async () => {
    const screen = render(<More />);
    await waitFor(() => expect(screen.getByText('Care timeline')).toBeTruthy());
    // Detail lines are the point of the rows — assert them, not just the labels.
    expect(screen.getByText(/2 entries/)).toBeTruthy();
    expect(screen.getByText('1 vaccination on file')).toBeTruthy();
    // The mocked appointment is in the future, so visits leads with it.
    expect(screen.getByText(/^Next: /)).toBeTruthy();
    expect(screen.getByText('Test results')).toBeTruthy();
    // Sections with no screen behind them are badged, never tappable rows.
    expect(screen.getAllByText('SOON').length).toBeGreaterThan(0);
  });

  it('re-derives the record rows when the pet switcher moves', async () => {
    const screen = render(<More />);
    // Defaults to the primary (first) pet.
    await waitFor(() => expect(screen.getByText('1 vaccination on file')).toBeTruthy());
    expect(screen.getByText('Mochi')).toBeTruthy();

    fireEvent.press(screen.getByText('Mochi'));

    // Pet 2 has two vaccines, three events, and no appointment of its own.
    await waitFor(() => expect(screen.getByText('2 vaccinations on file')).toBeTruthy());
    expect(screen.getByText(/3 entries/)).toBeTruthy();
    expect(screen.getByText('No visits yet')).toBeTruthy();
  });
});
