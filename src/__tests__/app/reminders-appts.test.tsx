import { render, waitFor } from '@testing-library/react-native';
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
jest.mock('@/components/ui/SegmentedControl', () => {
  const { View } = require('react-native');
  return { SegmentedControl: () => <View /> };
});

jest.mock('@/lib/auth', () => ({
  useAuth: () => ({ user: { id: 'u1', email: 'x@y.z' }, signOut: jest.fn() }),
}));

const mockFuture = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

jest.mock('@/lib/api', () => ({
  listReminders: () => Promise.resolve([]),
  getProfile: () => Promise.resolve({ id: 'u1', full_name: 'Test', role: 'client' }),
  listAppointments: () =>
    Promise.resolve([
      {
        id: 'a1',
        owner_id: 'u1',
        pet_id: null,
        service_name: 'Nutrition Guidance',
        price: null,
        visit_type: 'Virtual',
        scheduled_at: mockFuture,
        vet_id: null,
        vet_name: 'Dr. Cohen',
        status: 'scheduled',
        notes: null,
        created_at: new Date().toISOString(),
      },
    ]),
  updateProfile: jest.fn(),
}));

// Lottie renders the cat empty state; stub keeps the test light and lets us
// assert on its presence by test id.
jest.mock('lottie-react-native', () => {
  const { View } = require('react-native');
  const MockLottie = (props: object) => <View testID="cat-empty-state" {...props} />;
  return MockLottie;
});

describe('More / reminders', () => {
  it('shows an upcoming appointment as a reminder row, not the cat', async () => {
    const screen = render(<More />);
    await waitFor(() => expect(screen.getByText('Nutrition Guidance')).toBeTruthy());
    expect(screen.getByText('Virtual • Dr. Cohen')).toBeTruthy();
    expect(screen.queryByTestId('cat-empty-state')).toBeNull();
  });
});
