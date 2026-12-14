import { NextResponse } from 'next/server';
import { z } from 'zod';
import { db, ensureDbReady } from '@/db';
import { hardwareOrders } from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';
import { newId } from '@/db/seed';

const OrderSchema = z.object({
  edgeStickersQty: z.number().int().min(5).max(200),
  woodenStandsQty: z.number().int().min(0).max(20),
  plan: z.enum(['starter_6m', 'annual_12m']),
  deliveryAddress: z.string().trim().min(4).max(240),
  contactPhone: z.string().trim().min(7).max(30),
  paymentRef: z.string().trim().max(80).optional().default(''),
});

// Transparent ETB pricing
const EDGE_STICKER_ETB = 350;
const WOODEN_STAND_ETB = 1800;
const PLAN_ETB = {
  starter_6m: 3500,
  annual_12m: 6000,
};

export async function POST(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const body = await req.json();
  const parsed = OrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid order details' },
      { status: 400 }
    );
  }

  const totalEtb =
    parsed.data.edgeStickersQty * EDGE_STICKER_ETB +
    parsed.data.woodenStandsQty * WOODEN_STAND_ETB +
    PLAN_ETB[parsed.data.plan];

  const id = newId('ord');
  await db.insert(hardwareOrders).values({
    id,
    venueId: venue.id,
    edgeStickersQty: parsed.data.edgeStickersQty,
    woodenStandsQty: parsed.data.woodenStandsQty,
    plan: parsed.data.plan,
    totalEtb,
    deliveryAddress: parsed.data.deliveryAddress,
    contactPhone: parsed.data.contactPhone,
    paymentRef: parsed.data.paymentRef,
    status: parsed.data.paymentRef ? 'paid' : 'pending_payment',
    createdAt: Date.now(),
  });

  return NextResponse.json({ ok: true, id, totalEtb });
}
