import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { users, venues, menuCategories, menuItems, paymentMethods, tableTags } from '@/db/schema';
import { hashPassword } from '@/lib/auth-crypto';
import { createSession } from '@/lib/auth';
import { checkRateLimit, slugify } from '@/lib/security';
import { newId } from '@/db/seed';

const SignupSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  password: z.string().min(8).max(100),
  venueName: z.string().trim().min(2).max(80),
});

export async function POST(req: Request) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
    if (!checkRateLimit(`signup:${ip}`, 5, 60_000)) {
      return NextResponse.json({ error: 'Too many requests. Please wait a minute.' }, { status: 429 });
    }

    await ensureDbReady();
    const body = await req.json();
    const parsed = SignupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? 'Invalid input' },
        { status: 400 }
      );
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing.length > 0) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const now = Date.now();
    const userId = newId('usr');
    const venueId = newId('ven');
    let slug = slugify(parsed.data.venueName) || `venue-${crypto.randomInt(1000, 9999)}`;

    const slugTaken = await db.select({ id: venues.id }).from(venues).where(eq(venues.slug, slug)).limit(1);
    if (slugTaken.length > 0) {
      slug = `${slug}-${crypto.randomInt(100, 999)}`;
    }

    await db.insert(users).values({
      id: userId,
      email,
      name: parsed.data.name,
      passwordHash: hashPassword(parsed.data.password),
      createdAt: now,
    });

    await db.insert(venues).values({
      id: venueId,
      ownerId: userId,
      slug,
      name: parsed.data.venueName,
      tagline: 'Coffee · Kitchen · Hospitality',
      coverUrl:
        'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=80',
      logoUrl: '',
      accentColor: '#E11D48',
      wifiSsid: `${parsed.data.venueName.replace(/\s+/g, '')}_Guest`,
      wifiPassword: '',
      createdAt: now,
      updatedAt: now,
    });

    const catId = newId('cat');
    await db.insert(menuCategories).values({
      id: catId,
      venueId,
      name: 'Signature Drinks',
      sortOrder: 0,
    });

    await db.insert(menuItems).values({
      id: newId('item'),
      venueId,
      categoryId: catId,
      name: 'House Macchiato',
      description: 'Freshly pulled double espresso with steamed milk.',
      priceEtb: 140,
      available: 1,
      popular: 1,
      sortOrder: 0,
    });

    await db.insert(paymentMethods).values({
      id: newId('pay'),
      venueId,
      provider: 'telebirr',
      label: 'Telebirr',
      accountName: parsed.data.venueName.toUpperCase(),
      accountNumber: '0911000000',
      sortOrder: 0,
    });

    const code = String(crypto.randomInt(1000, 9999));
    await db.insert(tableTags).values({
      id: newId('tag'),
      venueId,
      code,
      label: 'Table 1',
      tagType: 'edge_sticker',
      active: 1,
      createdAt: now,
    });

    await createSession(userId);
    return NextResponse.json({ ok: true, slug });
  } catch (err) {
    console.error('Signup error:', err);
    return NextResponse.json({ error: 'Unable to create account right now.' }, { status: 500 });
  }
}
