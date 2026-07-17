import { renderRouter, waitFor } from 'expo-router/testing-library';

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

    await waitFor(() => expect(result.getPathname()).toBe('/login'));
    expect(result.toJSON()).toBeTruthy();
  }, 15000);
});
