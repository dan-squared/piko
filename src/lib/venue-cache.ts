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
  staleAt: number;
  expiresAt: number;
}

const MEM_STALE_MS = 30_000; // Serve immediately & refresh in background after 30s
const MEM_EXPIRE_MS = 120_000; // Hard expiry at 2m
const MEM_MAX_ENTRIES = 256;

const venueMemCache = new Map<string, CacheEntry<VenueBundle>>();
const tagMemCache = new Map<string, CacheEntry<TagLookup>>();
const venueInflight = new Map<string, Promise<VenueBundle | null>>();
const tagInflight = new Map<string, Promise<TagLookup | null>>();

function memSet<T>(map: Map<string, CacheEntry<T>>, key: string, value: T): void {
  if (map.size >= MEM_MAX_ENTRIES && !map.has(key)) {
    const firstKey = map.keys().next().value;
    if (firstKey !== undefined) map.delete(firstKey);
  }
  const now = Date.now();
  map.set(key, {
    value,
    staleAt: now + MEM_STALE_MS,
    expiresAt: now + MEM_EXPIRE_MS,
  });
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

function refreshVenueBundle(slug: string): Promise<VenueBundle | null> {
  const existing = venueInflight.get(slug);
  if (existing) return existing;

  const p = unstable_cache(
    () => fetchVenueBundleFromDb(slug),
    ['piko-venue-bundle-v3', slug],
    {
      revalidate: 300,
      tags: [`venue-slug-${slug}`],
    }
  )()
    .then((data) => {
      if (data) memSet(venueMemCache, slug, data);
      return data;
    })
    .finally(() => {
      venueInflight.delete(slug);
    });

  venueInflight.set(slug, p);
  return p;
}

function refreshTagLookup(code: string): Promise<TagLookup | null> {
  const existing = tagInflight.get(code);
  if (existing) return existing;

  const p = unstable_cache(
    () => fetchTagLookupFromDb(code),
    ['piko-tag-lookup', code],
    {
      revalidate: 600,
      tags: [`tag-${code}`],
    }
  )()
    .then((data) => {
      if (data) memSet(tagMemCache, code, data);
      return data;
    })
    .finally(() => {
      tagInflight.delete(code);
    });

  tagInflight.set(code, p);
  return p;
}

/**
 * Stampede-safe, two-tier cached public venue bundle for /v/[slug]:
 * - In-process SWR memory cache (<0.05ms, zero disk/JSON overhead)
 * - In-flight promise deduplication (at most 1 refresh per slug under 10k concurrent taps)
 * - Next.js Data Cache (shared across workers, invalidated via revalidateVenueCache)
 */
export async function getCachedVenueBundle(slug: string): Promise<VenueBundle | null> {
  const now = Date.now();
  const hit = venueMemCache.get(slug);
  if (hit && now < hit.expiresAt) {
    if (now >= hit.staleAt) {
      // Background refresh; swallow errors so stale data continues serving cleanly
      refreshVenueBundle(slug).catch(() => {});
    }
    return hit.value;
  }
  return refreshVenueBundle(slug);
}

/**
 * Stampede-safe, two-tier cached tag lookup for /t/[code] and /v/[slug]?t=code.
 */
export async function getCachedTagLookup(code: string): Promise<TagLookup | null> {
  const now = Date.now();
  const hit = tagMemCache.get(code);
  if (hit && now < hit.expiresAt) {
    if (now >= hit.staleAt) {
      refreshTagLookup(code).catch(() => {});
    }
    return hit.value;
  }
  return refreshTagLookup(code);
}

export function revalidateVenueCache(slug: string, tagCode?: string) {
  venueMemCache.delete(slug);
  venueInflight.delete(slug);
  if (tagCode) {
    tagMemCache.delete(tagCode);
    tagInflight.delete(tagCode);
  }
  revalidateTag(`venue-slug-${slug}`, 'max');
  if (tagCode) {
    revalidateTag(`tag-${tagCode}`, 'max');
  }
}
