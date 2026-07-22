import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';

// Same reanimated restore as routing.test — the tab pager needs the real module.
jest.dontMock('react-native-reanimated');

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

const mockDb: {
  session: { user: { id: string } } | null;
  role: 'client' | 'vet';
} = {
  session: null,
  role: 'client',
};

jest.mock('@/lib/supabase', () => {
  const builder = () => {
    const b: any = {
      maybeSingle: () =>
        Promise.resolve({
          data: mockDb.session ? { id: mockDb.session.user.id, full_name: 'Test User', role: mockDb.role } : null,
          error: null,
        }),
      then: (resolve: any, reject: any) => Promise.resolve({ data: [], error: null }).then(resolve, reject),
    };
    for (const m of ['select', 'eq', 'neq', 'in', 'gte', 'lte', 'order', 'limit', 'single', 'update', 'insert'])
      b[m] = () => b;
    return b;
  };
  return {
    supabase: {
      auth: {
        getSession: () => Promise.resolve({ data: { session: mockDb.session } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: jest.fn() } } }),
      },
      from: () => builder(),
      rpc: jest.fn(() => Promise.resolve({ data: null, error: null })),
      channel: jest.fn(() => ({ on: jest.fn().mockReturnThis(), subscribe: jest.fn() })),
      removeChannel: jest.fn(),
    },
  };
});

beforeEach(async () => {
  mockDb.session = { user: { id: 'client-1' } };
  mockDb.role = 'client';
  // Reset language so a Hebrew test can't leak into English expectations.
  await AsyncStorage.setItem('lang', 'en');
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  (Alert.alert as jest.Mock).mockRestore();
});

describe('language switch', () => {
  it('renders Hebrew tab labels when lang is he at boot', async () => {
    await AsyncStorage.setItem('lang', 'he');

    const result = renderRouter('src/app', { initialUrl: '/more' });

    // Dial + header both say עוד — use getAllByText.
    await waitFor(() => expect(result.getAllByText('עוד').length).toBeGreaterThan(0));
    expect(result.getByText('תזכורות')).toBeTruthy();
    expect(result.getByText('אחרונים')).toBeTruthy();
    expect(result.getByText('תוכניות טיפול')).toBeTruthy();
    expect(result.getAllByText('בית').length).toBeGreaterThan(0);
    expect(result.getAllByText('הודעות').length).toBeGreaterThan(0);
    expect(result.getAllByText('תורים').length).toBeGreaterThan(0);
  }, 15000);

  it('keeps the More segment selected when switching language mid-session', async () => {
    const result = renderRouter('src/app', { initialUrl: '/more' });

    await waitFor(() => expect(result.getByText('Recent')).toBeTruthy());

    fireEvent.press(result.getByText('Recent'));
    await waitFor(() => expect(result.getByText('Recent Visits')).toBeTruthy());

    fireEvent.press(result.getByText('עברית'));

    // Same logical tab (Recent) — labels and body flip to Hebrew; selection holds.
    await waitFor(() => expect(result.getByText('אחרונים')).toBeTruthy());
    expect(result.getByText('ביקורים אחרונים')).toBeTruthy();
    expect(result.getByText('אין ביקורים קודמים עדיין.')).toBeTruthy();
    // Dial labels refreshed via TabPager's useLang() subscription
    expect(result.getAllByText('בית').length).toBeGreaterThan(0);
    expect(result.getAllByText('עוד').length).toBeGreaterThan(0);
    expect(Alert.alert).toHaveBeenCalledWith('עוד רגע', expect.any(String));
  }, 15000);
});
