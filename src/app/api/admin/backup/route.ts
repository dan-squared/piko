import { NextResponse } from 'next/server';
import { db, ensureDbReady } from '@/db';
import {
  users,
  venues,
  menuCategories,
  menuItems,
  paymentMethods,
  tableTags,
  suggestions,
  hardwareOrders,
} from '@/db/schema';
import { timingSafeSecretEqual } from '@/lib/auth-crypto';

/**
 * Protected automated backup snapshot endpoint for Vercel Cron / GitHub Actions.
 * Authenticate with: Authorization: Bearer <BACKUP_CRON_SECRET>
 */
export async function GET(req: Request) {
  const secret = process.env.BACKUP_CRON_SECRET;
  if (!secret || secret.length < 16) {
    return NextResponse.json(
      { error: 'BACKUP_CRON_SECRET is not configured' },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token || !timingSafeSecretEqual(token, secret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await ensureDbReady();

  const [
    allUsers,
    allVenues,
    allCategories,
    allItems,
    allPayments,
    allTags,
    allSuggestions,
    allOrders,
  ] = await Promise.all([
    db
      .select({
        id: users.id,
        email: users.email,
        name: users.name,
        createdAt: users.createdAt,
      })
      .from(users),
    db.select().from(venues),
    db.select().from(menuCategories),
    db.select().from(menuItems),
    db.select().from(paymentMethods),
    db.select().from(tableTags),
    db.select().from(suggestions),
    db.select().from(hardwareOrders),
  ]);

  const payload = {
    version: 1,
    createdAt: new Date().toISOString(),
    counts: {
      users: allUsers.length,
      venues: allVenues.length,
      menuCategories: allCategories.length,
      menuItems: allItems.length,
      paymentMethods: allPayments.length,
      tableTags: allTags.length,
      suggestions: allSuggestions.length,
      hardwareOrders: allOrders.length,
    },
    tables: {
      users: allUsers,
      venues: allVenues,
      menuCategories: allCategories,
      menuItems: allItems,
      paymentMethods: allPayments,
      tableTags: allTags,
      suggestions: allSuggestions,
      hardwareOrders: allOrders,
    },
  };

  return new NextResponse(JSON.stringify(payload), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Disposition': `attachment; filename="piko-backup-${new Date()
        .toISOString()
        .slice(0, 10)}.json"`,
    },
  });
}
