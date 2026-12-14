import { unstable_cache, revalidateTag } from 'next/cache';
import { asc, eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import {
  venues,
  menuCategories,
  menuItems,
  paymentMethods,
  tableTags,
} from '@/db/schema';

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const MEM_TTL_MS = 60_000;
const MEM_MAX_ENTRIES = 256;

const venueMemCache = new Map<string, CacheEntry<VenueBundle | null>>();
const tagMemCache = new Map<string, CacheEntry<TagLookup | null>>();

function memGet<T>(map: Map<string, CacheEntry<T>>, key: string): T | undefined {
  const hit = map.get(key);
  if (!hit) return undefined;
  if (Date.now() > hit.expiresAt) {
    map.delete(key);
    return undefined;
  }
  return hit.value;
}

function memSet<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (map.size >= MEM_MAX_ENTRIES) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  map.set(key, { value, expiresAt: Date.now() + MEM_TTL_MS });
}

async function fetchVenueBundleFromDb(slug: string) {
  await ensureDbReady();
  const found = await db
    .select()
    .from(venues)
    .where(eq(venues.slug, slug))
    .limit(1);
  const venue = found[0];
  if (!venue) return null;

  const [categories, items, payments] = await Promise.all([
    db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.venueId, venue.id))
      .orderBy(asc(menuCategories.sortOrder)),
    db
      .select()
      .from(menuItems)
      .where(eq(menuItems.venueId, venue.id))
      .orderBy(asc(menuItems.sortOrder)),
    db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.venueId, venue.id))
      .orderBy(asc(paymentMethods.sortOrder)),
  ]);

  return { venue, categories, items, paymentMethods: payments };
}

export type VenueBundle = NonNullable<Awaited<ReturnType<typeof fetchVenueBundleFromDb>>>;

async function fetchTagLookupFromDb(code: string) {
  await ensureDbReady();
  const found = await db
    .select({
      tagId: tableTags.id,
      label: tableTags.label,
      active: tableTags.active,
      venueId: venues.id,
      slug: venues.slug,
    })
    .from(tableTags)
    .innerJoin(venues, eq(tableTags.venueId, venues.id))
    .where(eq(tableTags.code, code))
    .limit(1);

  return found[0] ?? null;
}

export type TagLookup = NonNullable<Awaited<ReturnType<typeof fetchTagLookupFromDb>>>;

/**
 * Two-tier cached public venue bundle for /v/[slug]:
 * 1) In-process memory TTL cache (<0.05ms, zero disk/JSON overhead)
 * 2) Next.js Data Cache (shared across workers, invalidated via revalidateVenueCache)
 */
export async function getCachedVenueBundle(slug: string): Promise<VenueBundle | null> {
  const mem = memGet(venueMemCache, slug);
  if (mem !== undefined) return mem;

  const data = await unstable_cache(
    () => fetchVenueBundleFromDb(slug),
    ['piko-venue-bundle-v3', slug],
    {
      revalidate: 300,
      tags: [`venue-slug-${slug}`],
    }
  )();

  memSet(venueMemCache, slug, data);
  return data;
}

/**
 * Two-tier cached tag lookup for /t/[code] and /v/[slug]?t=code.
 */
export async function getCachedTagLookup(code: string): Promise<TagLookup | null> {
  const mem = memGet(tagMemCache, code);
  if (mem !== undefined) return mem;

  const data = await unstable_cache(
    () => fetchTagLookupFromDb(code),
    ['piko-tag-lookup', code],
    {
      revalidate: 600,
      tags: [`tag-${code}`],
    }
  )();

  memSet(tagMemCache, code, data);
  return data;
}

export function revalidateVenueCache(slug: string, tagCode?: string) {
  venueMemCache.delete(slug);
  if (tagCode) {
    tagMemCache.delete(tagCode);
  }
  revalidateTag(`venue-slug-${slug}`, 'max');
  if (tagCode) {
    revalidateTag(`tag-${tagCode}`, 'max');
  }
}
