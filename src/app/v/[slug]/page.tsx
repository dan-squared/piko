import { notFound } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import type { Metadata } from 'next';
import { db, ensureDbReady } from '@/db';
import { venues, menuCategories, menuItems, paymentMethods, tableTags } from '@/db/schema';
import { GuestHubClient } from '@/components/guest/GuestHubClient';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  await ensureDbReady();
  const { slug } = await params;
  const rows = await db
    .select({ name: venues.name, tagline: venues.tagline })
    .from(venues)
    .where(eq(venues.slug, slug))
    .limit(1);

  if (!rows[0]) return { title: 'Venue not found' };
  return {
    title: rows[0].name,
    description: `${rows[0].tagline} — Instant menu, Wi-Fi, and payment details powered by Piko.`,
  };
}

export default async function VenueGuestPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string; src?: string }>;
}) {
  await ensureDbReady();
  const { slug } = await params;
  const sp = await searchParams;

  const found = await db.select().from(venues).where(eq(venues.slug, slug)).limit(1);
  const venue = found[0];
  if (!venue) notFound();

  const [cats, items, payments] = await Promise.all([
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

  let tableLabel: string | null = null;
  if (sp.t) {
    const tagRow = await db
      .select({ label: tableTags.label })
      .from(tableTags)
      .where(eq(tableTags.code, sp.t))
      .limit(1);
    tableLabel = tagRow[0]?.label ?? null;
  }

  const source: 'nfc' | 'qr' | 'direct' =
    sp.src === 'qr' ? 'qr' : sp.src === 'nfc' ? 'nfc' : 'direct';

  return (
    <GuestHubClient
      data={{
        venue,
        categories: cats,
        items,
        paymentMethods: payments,
        tableLabel,
        tagCode: sp.t ?? null,
        source,
      }}
    />
  );
}
