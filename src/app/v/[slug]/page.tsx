import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getCachedTagLookup, getCachedVenueBundle } from '@/lib/venue-cache';
import { GuestHubClient } from '@/components/guest/GuestHubClient';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const bundle = await getCachedVenueBundle(slug);

  if (!bundle) return { title: 'Venue not found' };
  return {
    title: bundle.venue.name,
    description: `${bundle.venue.tagline} — Instant menu, Wi-Fi, and payment details powered by Piko.`,
  };
}

export default async function VenueGuestPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string; src?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const [bundle, tagHit] = await Promise.all([
    getCachedVenueBundle(slug),
    sp.t ? getCachedTagLookup(sp.t) : Promise.resolve(null),
  ]);

  if (!bundle) notFound();

  const source: 'nfc' | 'qr' | 'direct' =
    sp.src === 'qr' ? 'qr' : sp.src === 'nfc' ? 'nfc' : 'direct';

  return (
    <GuestHubClient
      data={{
        venue: bundle.venue,
        categories: bundle.categories,
        items: bundle.items,
        paymentMethods: bundle.paymentMethods,
        tableLabel: tagHit?.label ?? null,
        tagCode: sp.t ?? null,
        source,
      }}
    />
  );
}
