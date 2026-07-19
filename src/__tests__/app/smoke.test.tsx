import { renderRouter, waitFor } from 'expo-router/testing-library';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: () => Promise.resolve({ data: { session: null } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: jest.fn() } } }),
    },
    channel: jest.fn(),
    removeChannel: jest.fn(),
  },
}));

describe('app boot', () => {
  it('renders the signed-out entry route without crashing', async () => {
    const result = renderRouter('src/app', { initialUrl: '/' });

    // Don't assert which screen the signed-out gate lands on — just that it
    // redirects away from the loading route and renders without crashing.
    await waitFor(() => expect(result.getPathname()).not.toBe('/'));
    expect(result.toJSON()).toBeTruthy();
  }, 15000);
});
