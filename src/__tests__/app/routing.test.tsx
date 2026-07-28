import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, renderRouter, waitFor } from 'expo-router/testing-library';
import { Alert } from 'react-native';
import { setPendingPet, takePendingPet } from '@/lib/booking';
import { getPendingInvite, setPendingInvite, clearPendingInvite } from '@/lib/invite';

// expo-router/testing-library force-mocks reanimated with its stripped-down
// mock, which lacks the useHandler/useEvent hooks the tab pager needs. The real
// module runs fine under jest (worklets resolver + setUpTests), so restore it.
// dontMock (not unmock) on purpose: unmock would hoist above the import and get
// overridden by the testing-library's own jest.mock call.
jest.dontMock('react-native-reanimated');

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('expo-font', () => ({
  ...jest.requireActual('expo-font'),
  useFonts: () => [true, null],
}));

// One mutable fixture the mock factory below closes over: the signed-in session,
// the role stored in the profiles row, and the rpc spy (claim_vet / bind_vet).
const mockDb: {
  session: { user: { id: string } } | null;
  role: 'client' | 'vet' | 'manager';
  rpc: jest.Mock;
  pets: Record<string, unknown>[];
  invites: Record<string, unknown>[];
} = {
  session: null,
  role: 'client',
  rpc: jest.fn(),
  // The owner's pets, for the screens that branch on how many there are.
  // Empty by default: every other test predates the pets query and expects none.
  pets: [],
  // vet_codes rows, as the manager's team screen reads them.
  invites: [],
};

jest.mock('@/lib/supabase', () => {
  // Minimal chainable PostgREST stub: every filter/order call returns the
  // builder; awaiting it yields an empty list; maybeSingle yields either the
  // profile row or the pet row, depending on which table was asked for.
  const builder = (table?: string) => {
    const b: any = {
      maybeSingle: () =>
        Promise.resolve({
          data:
            table === 'pets'
              ? {
                  id: 'p1',
                  owner_id: 'client-1',
                  name: 'Rex',
                  species: 'Dog',
                  breed: 'Beagle',
                  sex: 'Male',
                  spayed: true,
                  birthdate: null,
                  weight_lbs: 24,
                  allergies: [],
                  medical_notes: null,
                  photo_url: null,
                  photo_urls: [],
                  is_primary: true,
                  created_at: new Date().toISOString(),
                }
              : mockDb.session
                ? { id: mockDb.session.user.id, full_name: 'Test User', role: mockDb.role }
                : null,
          error: null,
        }),
      then: (resolve: any, reject: any) =>
        Promise.resolve({
          data: table === 'pets' ? mockDb.pets : table === 'vet_codes' ? mockDb.invites : [],
          error: null,
        }).then(resolve, reject),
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
      from: (table: string) => builder(table),
      rpc: (...args: unknown[]) => mockDb.rpc(...args),
      channel: jest.fn(() => ({ on: jest.fn().mockReturnThis(), subscribe: jest.fn() })),
      removeChannel: jest.fn(),
    },
  };
});

beforeEach(async () => {
  mockDb.session = null;
  mockDb.role = 'client';
  mockDb.rpc.mockReset();
  mockDb.pets = [];
  mockDb.invites = [];
  await clearPendingInvite();
  takePendingPet(); // module var: drain it so one test's pick can't leak into the next
  await AsyncStorage.setItem('lang', 'en');
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  (Alert.alert as jest.Mock).mockRestore();
});

describe('welcome screen sign-up buttons', () => {
  it('routes "Sign up as Pet Owner" to the client signup screen', async () => {
    const result = renderRouter('src/app', { initialUrl: '/welcome' });
    await waitFor(() => expect(result.getByText('Sign up as Pet Owner')).toBeTruthy());

    fireEvent.press(result.getByText('Sign up as Pet Owner'));
    await waitFor(() => expect(result.getPathname()).toBe('/signup'));
  }, 15000);

  it('routes "Sign up as Veterinarian" to the vet clinic-code screen', async () => {
    const result = renderRouter('src/app', { initialUrl: '/welcome' });
    await waitFor(() => expect(result.getByText('Sign up as Veterinarian')).toBeTruthy());

    fireEvent.press(result.getByText('Sign up as Veterinarian'));
    await waitFor(() => expect(result.getPathname()).toBe('/vet'));
  }, 15000);
});

describe('role-based routing after sign-in', () => {
  it('routes a client profile to the client tabs', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/' });
    await waitFor(() => expect(result.getPathname()).toBe('/home'));
  }, 15000);

  it('routes a vet profile to the vet dashboard', async () => {
    mockDb.session = { user: { id: 'vet-1' } };
    mockDb.role = 'vet';

    const result = renderRouter('src/app', { initialUrl: '/' });
    await waitFor(() => expect(result.getPathname()).toBe('/dashboard'));
  }, 15000);

  // The vet bar is the client's PagerTabBar, which speaks display indices while
  // expo-router speaks route names — and RTL reverses the display order. Tapping
  // a label is the one check that the adapter maps between them correctly.
  it('moves between vet tabs from the bar', async () => {
    mockDb.session = { user: { id: 'vet-1' } };
    mockDb.role = 'vet';

    const result = renderRouter('src/app', { initialUrl: '/' });
    await waitFor(() => expect(result.getPathname()).toBe('/dashboard'));

    fireEvent.press(result.getByLabelText('Schedule'));
    await waitFor(() => expect(result.getPathname()).toBe('/schedule'));

    fireEvent.press(result.getByLabelText('Clients'));
    await waitFor(() => expect(result.getPathname()).toBe('/clients'));

    fireEvent.press(result.getByLabelText('Account'));
    await waitFor(() => expect(result.getPathname()).toBe('/account'));
  }, 15000);

  // The filled + is a route like any other tab, but pressing it while it's the
  // focused one has to go *back* where you came from — not to the first tab.
  it('opens the operations hub and closes it back to the tab you came from', async () => {
    mockDb.session = { user: { id: 'vet-1' } };
    mockDb.role = 'vet';

    const result = renderRouter('src/app', { initialUrl: '/' });
    await waitFor(() => expect(result.getPathname()).toBe('/dashboard'));

    fireEvent.press(result.getByLabelText('Schedule'));
    await waitFor(() => expect(result.getPathname()).toBe('/schedule'));

    fireEvent.press(result.getByLabelText('All operations'));
    await waitFor(() => expect(result.getPathname()).toBe('/operations'));

    fireEvent.press(result.getByLabelText('All operations'));
    await waitFor(() => expect(result.getPathname()).toBe('/schedule'));
  }, 15000);

  // The account tab's management links are the only way into the menu/hours editors.
  it('reaches the services editor from the account tab', async () => {
    mockDb.session = { user: { id: 'vet-1' } };
    mockDb.role = 'vet';

    const result = renderRouter('src/app', { initialUrl: '/account' });
    await waitFor(() => expect(result.getPathname()).toBe('/account'));
    await waitFor(() => expect(result.getByText('Services & prices')).toBeTruthy());

    fireEvent.press(result.getByText('Services & prices'));
    await waitFor(() => expect(result.getPathname()).toBe('/services'));
    expect(result.getByText('Services & Prices')).toBeTruthy();
  }, 15000);
});

describe('booking wizard', () => {
  it('opens the vet step when a visit category is tapped', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/appointments' });
    await waitFor(() => expect(result.getByText('In-Clinic Visit')).toBeTruthy());

    fireEvent.press(result.getByText('In-Clinic Visit'));
    await waitFor(() => expect(result.getPathname()).toBe('/book/vet'));
  }, 15000);

  it('titles the tab with the pet home picked', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';
    setPendingPet({ id: 'p1', name: 'Rex' });

    const result = renderRouter('src/app', { initialUrl: '/appointments' });
    await waitFor(() => expect(result.getByText(/For Rex/)).toBeTruthy());

    fireEvent.press(result.getByText('In-Clinic Visit'));
    await waitFor(() => expect(result.getPathname()).toBe('/book/vet'));
  }, 15000);

  // Opened from the tab bar, so nobody has said who the visit is for.
  it('asks which pet when the owner has several, then gets on with it', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';
    mockDb.pets = [petRow('p1', 'Rex'), petRow('p2', 'Luna')];

    const result = renderRouter('src/app', { initialUrl: '/appointments' });
    await waitFor(() => expect(result.getByText("Who's this visit for?")).toBeTruthy());
    // The visit types wait behind the question — and so does the cat, which
    // only makes sense once there's something to book.
    expect(result.queryByText('In-Clinic Visit')).toBeNull();
    expect(result.queryByText('Nothing booked yet.')).toBeNull();

    fireEvent.press(result.getByText('Luna'));
    await waitFor(() => expect(result.getByText(/For Luna/)).toBeTruthy());
    expect(result.getByText('In-Clinic Visit')).toBeTruthy();
    expect(result.getByText('Nothing booked yet.')).toBeTruthy();

    // Wrong pet tapped: back to the question, cat and cards away again.
    fireEvent.press(result.getByText('Choose a different pet'));
    await waitFor(() => expect(result.getByText("Who's this visit for?")).toBeTruthy());
    expect(result.queryByText('In-Clinic Visit')).toBeNull();
    expect(result.queryByText('Nothing booked yet.')).toBeNull();
  }, 15000);

  it('never asks a one-pet owner — the tab just says whose it is', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';
    mockDb.pets = [petRow('p1', 'Rex')];

    const result = renderRouter('src/app', { initialUrl: '/appointments' });
    await waitFor(() => expect(result.getByText(/For Rex/)).toBeTruthy());
    expect(result.queryByText("Who's this visit for?")).toBeNull();
    expect(result.getByText('In-Clinic Visit')).toBeTruthy();
  }, 15000);
});

// A whole row, not just the fields the picker reads: listPets fills the shared
// pet cache, so a half-built row here surfaces as a crash in the pet profile.
function petRow(id: string, name: string) {
  return {
    id,
    name,
    owner_id: 'client-1',
    species: 'Dog',
    breed: 'Beagle',
    sex: 'Male',
    spayed: true,
    birthdate: null,
    weight_lbs: 24,
    allergies: [],
    medical_notes: null,
    photo_url: null,
    photo_urls: [],
    is_primary: true,
    created_at: new Date().toISOString(),
  };
}

describe('pet profile', () => {
  // Pressing a pet used to drop straight into the edit form. The route tree is
  // now pet/new (create) + pet/[id] (read-only profile) + pet/[id]/edit (form),
  // and `new` has to keep beating the dynamic segment.
  it('opens the read-only profile, not the edit form', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/p1' });

    await waitFor(() => expect(result.getAllByText('Rex').length).toBeGreaterThan(0));
    await waitFor(() => expect(result.getByTestId('fab-button')).toBeTruthy());
    // The details grid — the point of the screen. Also catches a field rename
    // silently blanking a cell (Pet.medical_notes, not .notes).
    expect(result.getByText('24 lbs')).toBeTruthy();
    expect(result.getByText('Beagle')).toBeTruthy();
    // The pet's own medical file, same rows as the More menu.
    expect(result.getByText('Care timeline')).toBeTruthy();
    // Form-only controls must not be here.
    expect(result.queryByText('Save Changes')).toBeNull();
  }, 15000);

  it('reaches the edit form from the profile pencil', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/p1' });
    await waitFor(() => expect(result.getAllByText('Rex').length).toBeGreaterThan(0));
    await waitFor(() => expect(result.getByTestId('fab-button')).toBeTruthy());

    fireEvent.press(result.getByLabelText('Edit pet details'));

    await waitFor(() => expect(result.getPathname()).toBe('/pet/p1/edit'));
    expect(result.getByText('Save Changes')).toBeTruthy();
  }, 15000);

  it('opens and closes the quick-action stack', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/p1' });
    await waitFor(() => expect(result.getAllByText('Rex').length).toBeGreaterThan(0));
    await waitFor(() => expect(result.getByTestId('fab-button')).toBeTruthy());

    // The action rows stay mounted (they animate in), so the scrim is the thing
    // that only exists while open — assert on it, not on the rows.
    expect(result.queryByTestId('fab-scrim')).toBeNull();

    // A closed row is out of the a11y tree (hence includeHiddenElements) AND
    // disabled, so reaching it anyway still fires nothing. pointerEvents on the
    // wrapper alone would not give either guarantee.
    fireEvent.press(result.getByText('Edit details', { includeHiddenElements: true }));
    expect(result.getPathname()).toBe('/pet/p1');

    // One button throughout — it morphs width rather than swapping forms.
    fireEvent.press(result.getByTestId('fab-button'));
    expect(result.getByTestId('fab-scrim')).toBeTruthy();

    // Tapping the scrim closes without running anything.
    fireEvent.press(result.getByTestId('fab-scrim'));
    await waitFor(() => expect(result.queryByTestId('fab-scrim')).toBeNull());
    expect(result.getPathname()).toBe('/pet/p1');
  }, 15000);

  it('runs a pet operation from the quick-action stack', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/p1' });
    await waitFor(() => expect(result.getAllByText('Rex').length).toBeGreaterThan(0));
    await waitFor(() => expect(result.getByTestId('fab-button')).toBeTruthy());

    fireEvent.press(result.getByTestId('fab-button'));
    fireEvent.press(result.getByText('Edit details'));

    await waitFor(() => expect(result.getPathname()).toBe('/pet/p1/edit'));
    // Picking an action also closes the stack.
    expect(result.queryByTestId('fab-scrim')).toBeNull();
  }, 15000);

  it('returns to the tabs rather than stacking one on the profile', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/p1' });
    await waitFor(() => expect(result.getAllByText('Rex').length).toBeGreaterThan(0));
    await waitFor(() => expect(result.getByTestId('fab-button')).toBeTruthy());

    fireEvent.press(result.getByTestId('fab-button'));
    fireEvent.press(result.getByText('Book a visit'));

    await waitFor(() => expect(result.getPathname()).toBe('/appointments'));
    // The profile must be gone, not parked under a second tabs instance.
    expect(result.queryByText('Care timeline')).toBeNull();
  }, 15000);

  it('keeps /pet/new on the create form', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/pet/new' });

    await waitFor(() => expect(result.getByText('Add Pet')).toBeTruthy());
  }, 15000);
});

describe('pet medical records', () => {
  // records/[petId] is deliberately not a second `[id]` route — that would
  // collide with pet/[id] in the typed-route union. These assert the route
  // resolves and that `section` survives the push (an unread section would
  // silently fall back to the timeline, so only a real render catches it).
  it('opens the visits section for a pet', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/records/p1?section=visits' });

    await waitFor(() => expect(result.getByText('Visits')).toBeTruthy());
    // Empty appointment list from the stub → the visits empty state, not the timeline's.
    expect(result.getByText('No visits for this pet yet.')).toBeTruthy();
  }, 15000);

  it('defaults to the care timeline when no section is given', async () => {
    mockDb.session = { user: { id: 'client-1' } };
    mockDb.role = 'client';

    const result = renderRouter('src/app', { initialUrl: '/records/p1' });

    await waitFor(() => expect(result.getAllByText('Care timeline').length).toBeGreaterThan(0));
    expect(result.getByText('No care history yet.')).toBeTruthy();
  }, 15000);
});

describe('vet signup code redemption', () => {
  it('claims the code, promotes to vet, and routes to the vet app', async () => {
    // The state right after a vet-door signup: session exists, profile row is
    // still 'client', a pending vet invite waits to be redeemed by index.tsx.
    mockDb.session = { user: { id: 'new-vet' } };
    mockDb.role = 'client';
    mockDb.rpc.mockImplementation((fn: string) => {
      if (fn === 'claim_vet') {
        mockDb.role = 'vet'; // the RPC flips the profiles row server-side
        return Promise.resolve({ data: { id: 'new-vet', role: 'vet' }, error: null });
      }
      return Promise.resolve({ data: null, error: null });
    });
    await setPendingInvite({ intent: 'vet', code: '482910' });

    const result = renderRouter('src/app', { initialUrl: '/' });

    await waitFor(() => expect(result.getPathname()).toBe('/dashboard'));
    expect(mockDb.rpc).toHaveBeenCalledWith('claim_vet', { p_code: '482910' });
    expect(await getPendingInvite()).toBeNull();
  }, 15000);

  it('surfaces a rejected code and falls back to the client app', async () => {
    mockDb.session = { user: { id: 'new-vet-bad-code' } };
    mockDb.role = 'client';
    // PostgREST rejection (raise exception in claim_vet) — carries a `code`.
    mockDb.rpc.mockResolvedValue({
      data: null,
      error: { code: 'P0001', message: 'That code is not valid' },
    });
    await setPendingInvite({ intent: 'vet', code: '000000' });

    const result = renderRouter('src/app', { initialUrl: '/' });

    await waitFor(() => expect(result.getPathname()).toBe('/home'));
    expect(Alert.alert).toHaveBeenCalledWith('Clinic code rejected', expect.stringContaining('That code is not valid'));
    // Rejection is final: the invite must not linger and re-fire on relaunch.
    expect(await getPendingInvite()).toBeNull();
  }, 15000);

  it('binds a client with a vet code and routes to the client tabs', async () => {
    mockDb.session = { user: { id: 'new-client' } };
    mockDb.role = 'client';
    mockDb.rpc.mockResolvedValue({ data: { id: 'new-client', role: 'client' }, error: null });
    await setPendingInvite({ intent: 'client', code: '482910' });

    const result = renderRouter('src/app', { initialUrl: '/' });

    await waitFor(() => expect(result.getPathname()).toBe('/home'));
    expect(mockDb.rpc).toHaveBeenCalledWith('bind_vet', { p_code: '482910' });
  }, 15000);
});

describe('manager', () => {
  it('lands in the vet app, same as a vet', async () => {
    mockDb.session = { user: { id: 'mgr-1' } };
    mockDb.role = 'manager';

    const result = renderRouter('src/app', { initialUrl: '/' });
    await waitFor(() => expect(result.getPathname()).toBe('/dashboard'));
  }, 15000);

  it('reaches the team screen from the account tab', async () => {
    mockDb.session = { user: { id: 'mgr-1' } };
    mockDb.role = 'manager';

    const result = renderRouter('src/app', { initialUrl: '/account' });
    await waitFor(() => expect(result.getByText('Team')).toBeTruthy());

    fireEvent.press(result.getByText('Team'));
    await waitFor(() => expect(result.getPathname()).toBe('/team'));
    expect(result.getByText('Invite a veterinarian')).toBeTruthy();
  }, 15000);

  // The row is the only thing separating the two roles in the vet app, so its
  // absence for a plain vet is the whole guard, not a cosmetic detail.
  it('hides the team row from a plain vet', async () => {
    mockDb.session = { user: { id: 'vet-1' } };
    mockDb.role = 'vet';

    const result = renderRouter('src/app', { initialUrl: '/account' });
    await waitFor(() => expect(result.getByText('Sign out')).toBeTruthy());
    expect(result.queryByText('Team')).toBeNull();
  }, 15000);

  it('mints a code and shows it to read out', async () => {
    mockDb.session = { user: { id: 'mgr-1' } };
    mockDb.role = 'manager';
    mockDb.rpc.mockImplementation((fn: string) =>
      fn === 'create_vet_invite'
        ? Promise.resolve({ data: { code: '731905', label: null, claimed_by: null }, error: null })
        : Promise.resolve({ data: null, error: null }),
    );

    const result = renderRouter('src/app', { initialUrl: '/team' });
    await waitFor(() => expect(result.getByText('Invite a veterinarian')).toBeTruthy());

    fireEvent.press(result.getByText('Invite a veterinarian'));
    await waitFor(() => expect(result.getByText('Create code')).toBeTruthy());
    fireEvent.press(result.getByText('Create code'));

    await waitFor(() => expect(result.getByText('731905')).toBeTruthy());
    expect(mockDb.rpc).toHaveBeenCalledWith('create_vet_invite', { p_label: null });
  }, 15000);

  it('separates codes waiting to be used from vets who joined', async () => {
    mockDb.session = { user: { id: 'mgr-1' } };
    mockDb.role = 'manager';
    mockDb.invites = [
      { code: '111111', label: 'Dr. Pending', created_by: 'mgr-1', claimed_by: null, claimed_at: null },
      { code: '222222', label: null, created_by: 'mgr-1', claimed_by: 'vet-9', claimed_at: new Date().toISOString() },
    ];

    const result = renderRouter('src/app', { initialUrl: '/team' });

    await waitFor(() => expect(result.getByText('Waiting to be used')).toBeTruthy());
    expect(result.getByText('111111')).toBeTruthy();
    // Claimed: shown by who holds it, not by the spent code.
    expect(result.queryByText('222222')).toBeNull();
  }, 15000);
});
