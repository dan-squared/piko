import { after, NextResponse } from 'next/server';
import { db, ensureDbReady } from '@/db';
import { events } from '@/db/schema';
import { getCachedTagLookup } from '@/lib/venue-cache';
import { checkRateLimit } from '@/lib/security';
import { newId } from '@/db/seed';

export async function GET(
  req: Request,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const cleanCode = code.trim();
  const url = new URL(req.url);
  const srcParam = url.searchParams.get('src');
  const source = srcParam === 'qr' ? 'qr' : 'nfc';

  // Two-tier cached tag lookup: <0.05ms in-memory hit, 0 DB reads under high concurrency
  const hit = await getCachedTagLookup(cleanCode);
  if (!hit || !hit.active) {
    return NextResponse.redirect(new URL('/', req.url), 302);
  }

  // Non-blocking tap analytics via Next.js after(): 302 redirect returns immediately
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  if (checkRateLimit(`tap:${ip}:${cleanCode}`, 4, 30_000)) {
    const ts = Date.now();
    after(async () => {
      try {
        await ensureDbReady();
        await db.insert(events).values({
          id: newId('evt'),
          venueId: hit.venueId,
          tagId: hit.tagId,
          eventType: 'tap_scan',
          source,
          createdAt: ts,
        });
      } catch {
        // Non-critical analytics write
      }
    });
  }

  const res = NextResponse.redirect(
    new URL(`/v/${hit.slug}?t=${encodeURIComponent(cleanCode)}&src=${source}`, req.url),
    302
  );
  res.headers.set('Cache-Control', 'no-store');
  return res;
}
