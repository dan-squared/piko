import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { events, venues, tableTags } from '@/db/schema';
import { checkRateLimit } from '@/lib/security';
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
  ]),
  source: z.enum(['nfc', 'qr', 'direct']).optional().default('direct'),
  itemId: z.string().max(64).optional(),
  meta: z.string().max(120).optional(),
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`track:${ip}`, 120, 60_000)) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    await ensureDbReady();
    const body = await req.json();
    const parsed = TrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const venueExists = await db
      .select({ id: venues.id })
      .from(venues)
      .where(eq(venues.id, parsed.data.venueId))
      .limit(1);

    if (venueExists.length === 0) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    let tagId: string | null = null;
    if (parsed.data.tagCode) {
      const tag = await db
        .select({ id: tableTags.id })
        .from(tableTags)
        .where(eq(tableTags.code, parsed.data.tagCode))
        .limit(1);
      tagId = tag[0]?.id ?? null;
    }

    await db.insert(events).values({
      id: newId('evt'),
      venueId: parsed.data.venueId,
      tagId,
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
