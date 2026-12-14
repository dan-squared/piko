import { NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { suggestions, events, venues } from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';
import { checkRateLimit } from '@/lib/security';
import { newId } from '@/db/seed';

const CreateSuggestionSchema = z.object({
  venueId: z.string().min(1).max(64),
  rating: z.number().int().min(1).max(5),
  message: z.string().trim().min(3, 'Please share a quick note.').max(600),
  guestContact: z.string().trim().max(80).optional().default(''),
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for') ?? 'local';
    if (!checkRateLimit(`sug:${ip}`, 15, 60_000)) {
      return NextResponse.json({ error: 'Please wait a moment before sending another note.' }, { status: 429 });
    }

    await ensureDbReady();
    const body = await req.json();
    const parsed = CreateSuggestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid feedback' },
        { status: 400 }
      );
    }

    const venueExists = await db
      .select({ id: venues.id })
      .from(venues)
      .where(eq(venues.id, parsed.data.venueId))
      .limit(1);
    if (venueExists.length === 0) {
      return NextResponse.json({ error: 'Venue not found' }, { status: 404 });
    }

    const now = Date.now();
    await db.insert(suggestions).values({
      id: newId('sug'),
      venueId: parsed.data.venueId,
      rating: parsed.data.rating,
      message: parsed.data.message,
      guestContact: parsed.data.guestContact,
      resolved: 0,
      createdAt: now,
    });

    await db.insert(events).values({
      id: newId('evt'),
      venueId: parsed.data.venueId,
      eventType: 'suggestion_submit',
      source: 'direct',
      createdAt: now,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Suggestion error:', err);
    return NextResponse.json({ error: 'Could not send feedback.' }, { status: 500 });
  }
}

const ResolveSchema = z.object({
  id: z.string().min(1),
  resolved: z.boolean(),
});

export async function PATCH(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = ResolveSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input' }, { status: 400 });

  await db
    .update(suggestions)
    .set({ resolved: parsed.data.resolved ? 1 : 0 })
    .where(and(eq(suggestions.id, parsed.data.id), eq(suggestions.venueId, venue.id)));

  return NextResponse.json({ ok: true });
}
