import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { db, ensureDbReady } from '@/db';
import { events } from '@/db/schema';
import { checkRateLimit } from '@/lib/security';
import { getCachedTagLookup } from '@/lib/venue-cache';
import { newId } from '@/db/seed';

const TrackSchema = z.object({
  venueId: z.string().min(1).max(64),
  tagCode: z.string().max(32).optional(),
  eventType: z.enum([
    'tap_scan',
    'menu_open',
    'item_click',
    'pay_open',
    'pay_copy',
    'wifi_open',
    'wifi_copy',
    'review_click',
  ]),
  source: z.enum(['nfc', 'qr', 'direct']).optional().default('direct'),
  itemId: z.string().max(64).optional(),
  meta: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (!checkRateLimit(`track:${ip}`, 90, 60_000)) {
      return NextResponse.json({ ok: true }, { status: 202 });
    }

    const contentLength = Number(req.headers.get('content-length') ?? '0');
    if (Number.isFinite(contentLength) && contentLength > 4096) {
      return NextResponse.json({ ok: false }, { status: 413 });
    }

    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const payload = parsed.data;
    const ts = Date.now();

    // Flush event asynchronously after returning 202 so guest taps never wait on DB I/O
    after(async () => {
      try {
        const tagHit = payload.tagCode ? await getCachedTagLookup(payload.tagCode) : null;
        await ensureDbReady();
        await db.insert(events).values({
          id: newId('evt'),
          venueId: payload.venueId,
          tagId: tagHit?.tagId ?? null,
          eventType: payload.eventType,
          source: payload.source,
          itemId: payload.itemId ?? null,
          meta: payload.meta ?? null,
          createdAt: ts,
        });
      } catch {
        // Non-critical analytics write
      }
    });

    return NextResponse.json({ ok: true }, { status: 202 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
