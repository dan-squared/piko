import { NextResponse } from 'next/server';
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

    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    // Use cached tag lookup instead of 2 extra SELECT roundtrips per interaction
    const tagHit = parsed.data.tagCode ? await getCachedTagLookup(parsed.data.tagCode) : null;

    await ensureDbReady();
    await db.insert(events).values({
      id: newId('evt'),
      venueId: parsed.data.venueId,
      tagId: tagHit?.tagId ?? null,
      eventType: parsed.data.eventType,
      source: parsed.data.source,
      itemId: parsed.data.itemId ?? null,
      meta: parsed.data.meta ?? null,
      createdAt: Date.now(),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
