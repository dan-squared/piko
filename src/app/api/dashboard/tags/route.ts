import { NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { tableTags } from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';
import { newId } from '@/db/seed';

const CreateTagSchema = z.object({
  label: z.string().trim().min(1).max(60),
  tagType: z.enum(['edge_sticker', 'wooden_stand']).default('edge_sticker'),
});

const UpdateTagSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(60).optional(),
  active: z.boolean().optional(),
});

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = CreateTagSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid tag details' }, { status: 400 });

  // Generate unique 4-digit dynamic code
  let code = String(Math.floor(1000 + Math.random() * 8999));
  for (let i = 0; i < 6; i++) {
    const clash = await db
      .select({ id: tableTags.id })
      .from(tableTags)
      .where(eq(tableTags.code, code))
      .limit(1);
    if (clash.length === 0) break;
    code = String(Math.floor(10000 + Math.random() * 89999));
  }

  const id = newId('tag');
  await db.insert(tableTags).values({
    id,
    venueId: venue.id,
    code,
    label: parsed.data.label,
    tagType: parsed.data.tagType,
    active: 1,
    createdAt: Date.now(),
  });

  return NextResponse.json({ ok: true, id, code });
}

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = UpdateTagSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid update' }, { status: 400 });

  const existing = await db
    .select()
    .from(tableTags)
    .where(and(eq(tableTags.id, parsed.data.id), eq(tableTags.venueId, venue.id)))
    .limit(1);
  if (existing.length === 0) return NextResponse.json({ error: 'Tag not found' }, { status: 404 });

  await db
    .update(tableTags)
    .set({
      label: parsed.data.label ?? existing[0].label,
      active:
        parsed.data.active !== undefined ? (parsed.data.active ? 1 : 0) : existing[0].active,
    })
    .where(and(eq(tableTags.id, parsed.data.id), eq(tableTags.venueId, venue.id)));

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const url = new URL(req.url);
  const id = url.searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await db
    .delete(tableTags)
    .where(and(eq(tableTags.id, id), eq(tableTags.venueId, venue.id)));

  return NextResponse.json({ ok: true });
}
