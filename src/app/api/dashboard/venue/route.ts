import { NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import { venues, paymentMethods } from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';
import { sanitizeUrl } from '@/lib/security';
import { newId } from '@/db/seed';

const PaymentInputSchema = z.object({
  id: z.string().optional(),
  provider: z.enum(['telebirr', 'cbe', 'boa', 'dashen', 'awash', 'other']),
  label: z.string().trim().min(1).max(60),
  accountName: z.string().trim().min(1).max(100),
  accountNumber: z.string().trim().min(3).max(40),
  qrImageUrl: z.string().trim().max(500).optional().default(''),
});

const UpdateVenueSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  tagline: z.string().trim().max(120).optional(),
  coverUrl: z.string().trim().max(500).optional(),
  logoUrl: z.string().trim().max(500).optional(),
  accentColor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  wifiSsid: z.string().trim().max(80).optional(),
  wifiPassword: z.string().trim().max(80).optional(),
  instagramUrl: z.string().trim().max(240).optional(),
  tiktokUrl: z.string().trim().max(240).optional(),
  mapsUrl: z.string().trim().max(240).optional(),
  phone: z.string().trim().max(40).optional(),
  paymentMethods: z.array(PaymentInputSchema).max(10).optional(),
});

export async function PATCH(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = UpdateVenueSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid venue settings' },
      { status: 400 }
    );
  }

  const d = parsed.data;
  await db
    .update(venues)
    .set({
      name: d.name ?? venue.name,
      tagline: d.tagline ?? venue.tagline,
      coverUrl: d.coverUrl !== undefined ? sanitizeUrl(d.coverUrl) : venue.coverUrl,
      logoUrl: d.logoUrl !== undefined ? sanitizeUrl(d.logoUrl) : venue.logoUrl,
      accentColor: d.accentColor ?? venue.accentColor,
      wifiSsid: d.wifiSsid ?? venue.wifiSsid,
      wifiPassword: d.wifiPassword ?? venue.wifiPassword,
      instagramUrl:
        d.instagramUrl !== undefined ? sanitizeUrl(d.instagramUrl) : venue.instagramUrl,
      tiktokUrl: d.tiktokUrl !== undefined ? sanitizeUrl(d.tiktokUrl) : venue.tiktokUrl,
      mapsUrl: d.mapsUrl !== undefined ? sanitizeUrl(d.mapsUrl) : venue.mapsUrl,
      phone: d.phone ?? venue.phone,
      updatedAt: Date.now(),
    })
    .where(eq(venues.id, venue.id));

  if (d.paymentMethods) {
    await db.delete(paymentMethods).where(eq(paymentMethods.venueId, venue.id));
    for (let i = 0; i < d.paymentMethods.length; i++) {
      const p = d.paymentMethods[i];
      await db.insert(paymentMethods).values({
        id: p.id && p.id.startsWith('pay_') ? p.id : newId('pay'),
        venueId: venue.id,
        provider: p.provider,
        label: p.label,
        accountName: p.accountName,
        accountNumber: p.accountNumber,
        qrImageUrl: sanitizeUrl(p.qrImageUrl ?? ''),
        sortOrder: i,
      });
    }
  }

  return NextResponse.json({ ok: true });
}
