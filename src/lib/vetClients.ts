import type { VetClient } from '@/lib/api';

// The vet's roster, cut by town. A pilot clinic serves one or two places, so
// the clients tab opens on the towns rather than on a hundred-row list: press
// Omer, get Omer's households.

export type CityGroup = { city: string | null; slug: string; clients: VetClient[] };

// The route segment for a town. Lowercased, spaces hyphenated, and NOT
// percent-encoded: expo-router encodes on push and decodes on read, so an
// encoded slug would come back out of useLocalSearchParams decoded and stop
// matching itself — silently, and only in Hebrew. Leaving the raw characters
// alone makes the round trip an identity in both languages. Matching always
// goes forward (slug a candidate, compare), never backward.
export const CITY_UNSET = 'no-city';

export function citySlug(city: string | null | undefined): string {
  const trimmed = city?.trim().toLowerCase().replace(/\s+/g, '-');
  return trimmed || CITY_UNSET;
}

export function groupClientsByCity(clients: VetClient[]): CityGroup[] {
  const groups = new Map<string, CityGroup>();
  for (const client of clients) {
    const city = client.owner.city?.trim() || null;
    const slug = citySlug(city);
    const group = groups.get(slug) ?? { city, slug, clients: [] };
    group.clients.push(client);
    groups.set(slug, group);
  }
  // Towns alphabetically, and the cityless bucket last — it's a to-do list, not
  // a place. Clients arrive already sorted by name from listVetClients.
  return [...groups.values()].sort((a, b) => {
    if (!a.city || !b.city) return a.city ? -1 : b.city ? 1 : 0;
    return a.city.localeCompare(b.city);
  });
}
