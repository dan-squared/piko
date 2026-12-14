import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { tableTags, venues, events } from '@/db/schema';
import { newId } from '@/db/seed';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  await ensureDbReady();
  const { code } = await context.params;
  const cleanCode = code.trim();
  const url = new URL(req.url);
  const srcParam = url.searchParams.get('src');
  const source = srcParam === 'qr' ? 'qr' : 'nfc';

  const found = await db
    .select({
      tagId: tableTags.id,
      active: tableTags.active,
      venueId: venues.id,
      slug: venues.slug,
    })
    .from(tableTags)
    .innerJoin(venues, eq(tableTags.venueId, venues.id))
    .where(eq(tableTags.code, cleanCode))
    .limit(1);

  const hit = found[0];
  if (!hit || !hit.active) {
    return NextResponse.redirect(new URL('/', req.url), 302);
  }

  // Passive scan logging — zero waiter effort
  await db.insert(events).values({
    id: newId('evt'),
    venueId: hit.venueId,
    tagId: hit.tagId,
    eventType: 'tap_scan',
    source,
    createdAt: Date.now(),
  });

  return NextResponse.redirect(
    new URL(`/v/${hit.slug}?t=${encodeURIComponent(cleanCode)}&src=${source}`, req.url),
    302
  );
}
