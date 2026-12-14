import { NextResponse } from 'next/server';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { menuCategories, menuItems } from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';
import { sanitizeMediaUrl } from '@/lib/security';
import { formatIngredients, toTitleCase } from '@/lib/ethiopia';
import { revalidateVenueCache } from '@/lib/venue-cache';
import { newId } from '@/db/seed';

const CreateCategorySchema = z.object({
  kind: z.literal('category'),
  name: z.string().trim().min(1).max(60),
});

const CreateItemSchema = z.object({
  kind: z.literal('item'),
  categoryId: z.string().optional(),
  customCategoryName: z.string().trim().max(60).optional(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(260).optional().default(''),
  ingredients: z.string().trim().max(240).optional().default(''),
  fasting: z.boolean().optional().default(false),
  priceEtb: z.number().int().min(1).max(500_000),
  imageUrl: z.string().trim().max(450_000).optional().default(''),
  popular: z.boolean().optional().default(false),
});

const UpdateItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80).optional(),
  description: z.string().trim().max(260).optional(),
  ingredients: z.string().trim().max(240).optional(),
  fasting: z.boolean().optional(),
  priceEtb: z.number().int().min(1).max(500_000).optional(),
  imageUrl: z.string().trim().max(450_000).optional(),
  available: z.boolean().optional(),
  popular: z.boolean().optional(),
  categoryId: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  if (body?.kind === 'category') {
    const parsed = CreateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid category name' }, { status: 400 });
    }
    const formattedName = toTitleCase(parsed.data.name);
    const id = newId('cat');
    await db.insert(menuCategories).values({
      id,
      venueId: venue.id,
      name: formattedName,
      sortOrder: 99,
    });
    revalidateVenueCache(venue.slug);
    return NextResponse.json({ ok: true, id, name: formattedName });
  }

  const parsed = CreateItemSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid menu item' },
      { status: 400 }
    );
  }

  let resolvedCategoryId = parsed.data.categoryId ?? '';

  // Allow creating or matching a custom category inline when adding a menu item
  if (parsed.data.customCategoryName && parsed.data.customCategoryName.trim()) {
    const customName = toTitleCase(parsed.data.customCategoryName);
    const existingCats = await db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.venueId, venue.id));
    const match = existingCats.find(
      (c) => c.name.toLowerCase() === customName.toLowerCase()
    );
    if (match) {
      resolvedCategoryId = match.id;
    } else {
      resolvedCategoryId = newId('cat');
      await db.insert(menuCategories).values({
        id: resolvedCategoryId,
        venueId: venue.id,
        name: customName,
        sortOrder: existingCats.length,
      });
    }
  }

  if (!resolvedCategoryId) {
    return NextResponse.json({ error: 'Please select or enter a category' }, { status: 400 });
  }

  // Verify category belongs to this venue
  const cat = await db
    .select({ id: menuCategories.id })
    .from(menuCategories)
    .where(
      and(eq(menuCategories.id, resolvedCategoryId), eq(menuCategories.venueId, venue.id))
    )
    .limit(1);
  if (cat.length === 0) return NextResponse.json({ error: 'Category not found' }, { status: 404 });

  const id = newId('item');
  await db.insert(menuItems).values({
    id,
    venueId: venue.id,
    categoryId: resolvedCategoryId,
    name: toTitleCase(parsed.data.name),
    description: parsed.data.description,
    ingredients: formatIngredients(parsed.data.ingredients),
    fasting: parsed.data.fasting ? 1 : 0,
    priceEtb: parsed.data.priceEtb,
    imageUrl: sanitizeMediaUrl(parsed.data.imageUrl),
    available: 1,
    popular: parsed.data.popular ? 1 : 0,
    sortOrder: 99,
  });

  revalidateVenueCache(venue.slug);
  return NextResponse.json({ ok: true, id, categoryId: resolvedCategoryId });
}

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = UpdateItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid update' }, { status: 400 });

  const existing = await db
    .select()
    .from(menuItems)
    .where(and(eq(menuItems.id, parsed.data.id), eq(menuItems.venueId, venue.id)))
    .limit(1);
  if (existing.length === 0) return NextResponse.json({ error: 'Item not found' }, { status: 404 });
  const cur = existing[0];

  await db
    .update(menuItems)
    .set({
      name: parsed.data.name ? toTitleCase(parsed.data.name) : cur.name,
      description: parsed.data.description ?? cur.description,
      ingredients:
        parsed.data.ingredients !== undefined
          ? formatIngredients(parsed.data.ingredients)
          : cur.ingredients,
      fasting:
        parsed.data.fasting !== undefined ? (parsed.data.fasting ? 1 : 0) : cur.fasting,
      priceEtb: parsed.data.priceEtb ?? cur.priceEtb,
      imageUrl:
        parsed.data.imageUrl !== undefined
          ? sanitizeMediaUrl(parsed.data.imageUrl)
          : cur.imageUrl,
      available:
        parsed.data.available !== undefined ? (parsed.data.available ? 1 : 0) : cur.available,
      popular: parsed.data.popular !== undefined ? (parsed.data.popular ? 1 : 0) : cur.popular,
      categoryId: parsed.data.categoryId ?? cur.categoryId,
    })
    .where(and(eq(menuItems.id, cur.id), eq(menuItems.venueId, venue.id)));

  revalidateVenueCache(venue.slug);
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
  const kind = url.searchParams.get('kind') ?? 'item';
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  if (kind === 'category') {
    await db
      .delete(menuCategories)
      .where(and(eq(menuCategories.id, id), eq(menuCategories.venueId, venue.id)));
  } else {
    await db
      .delete(menuItems)
      .where(and(eq(menuItems.id, id), eq(menuItems.venueId, venue.id)));
  }

  revalidateVenueCache(venue.slug);
  return NextResponse.json({ ok: true });
}
