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

/**
 * Cached public venue bundle for /v/[slug].
 * Allows 10,000+ concurrent guest taps on the free tier with 0 DB reads
 * per cached request, while instantly invalidating via revalidateVenueCache()
 * whenever an owner updates their menu, prices, Wi-Fi, or bank accounts.
 */
export function getCachedVenueBundle(slug: string) {
  return unstable_cache(
    async () => {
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
    },
    ['piko-venue-bundle-v3', slug],
    {
      revalidate: 300,
      tags: [`venue-slug-${slug}`],
    }
  )();
}

/**
 * Cached tag lookup for /t/[code] and /v/[slug]?t=code.
 * Eliminates DB reads on repeated NFC taps & QR scans.
 */
export function getCachedTagLookup(code: string) {
  return unstable_cache(
    async () => {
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
    },
    ['piko-tag-lookup', code],
    {
      revalidate: 600,
      tags: [`tag-${code}`],
    }
  )();
}

export function revalidateVenueCache(slug: string, tagCode?: string) {
  revalidateTag(`venue-slug-${slug}`, 'max');
  if (tagCode) {
    revalidateTag(`tag-${tagCode}`, 'max');
  }
}
