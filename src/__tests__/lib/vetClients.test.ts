import type { VetClient } from '@/lib/api';
import { CITY_UNSET, citySlug, groupClientsByCity } from '@/lib/vetClients';

// Only owner.city and owner.full_name matter to the grouping.
function client(name: string, city: string | null): VetClient {
  return { owner: { id: name, full_name: name, city }, pets: [], appts: [] } as unknown as VetClient;
}

describe('groupClientsByCity', () => {
  it('groups by town, alphabetically, with the cityless bucket last', () => {
    const groups = groupClientsByCity([
      client('Dana', 'Omer'),
      client('Eli', null),
      client('Noa', "Be'er Sheva"),
      client('Yossi', 'Omer'),
    ]);

    expect(groups.map((g) => g.city)).toEqual(["Be'er Sheva", 'Omer', null]);
    expect(groups[1].clients.map((c) => c.owner.full_name)).toEqual(['Dana', 'Yossi']);
    expect(groups[2].slug).toBe(CITY_UNSET);
  });

  it('treats blank and missing towns as the same bucket', () => {
    const groups = groupClientsByCity([client('A', '   '), client('B', null)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].clients).toHaveLength(2);
  });

  it('slugs case-insensitively and hyphenates spaces', () => {
    expect(citySlug('Omer')).toBe(citySlug('omer'));
    expect(citySlug("Be'er Sheva")).toBe("be'er-sheva");
    expect(citySlug('  ')).toBe(CITY_UNSET);
  });

  // expo-router encodes a param on push and decodes it on read. A slug that
  // percent-encodes itself therefore comes back out DECODED and stops matching
  // — in Hebrew only, since English has nothing to encode. Leave the raw
  // characters alone and the round trip is an identity.
  it('survives the router round trip for a Hebrew town', () => {
    const slug = citySlug('עומר');
    expect(slug).toBe('עומר');
    expect(decodeURIComponent(encodeURIComponent(slug))).toBe(slug);
    expect(slug).not.toContain('/');
    expect(groupClientsByCity([client('A', 'עומר')])[0].slug).toBe(slug);
  });
});
