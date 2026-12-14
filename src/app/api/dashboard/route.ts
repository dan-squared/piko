import { NextResponse } from 'next/server';
import { asc, desc, eq, gte, and } from 'drizzle-orm';
import { db, ensureDbReady } from '@/db';
import {
  menuCategories,
  menuItems,
  paymentMethods,
  tableTags,
  events,
  suggestions,
  hardwareOrders,
} from '@/db/schema';
import { getSessionUser, getPrimaryVenueForUser } from '@/lib/auth';

const DAY_MS = 86400_000;
const EAT_OFFSET_MS = 3 * 3600_000; // Addis Ababa (UTC+3)

function eatDayKey(ts: number): string {
  const d = new Date(ts + EAT_OFFSET_MS);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export async function GET(req: Request) {
  await ensureDbReady();
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  const url = new URL(req.url);
  const rangeParam = url.searchParams.get('range') ?? '14d';
  const days =
    rangeParam === 'today' ? 1 : rangeParam === '7d' ? 7 : rangeParam === '30d' ? 30 : 14;

  const now = Date.now();
  const windowStart = now - days * DAY_MS;
  const prevWindowStart = windowStart - days * DAY_MS;

  const [cats, items, payments, tags, recentEvents, allSuggestions, orders] = await Promise.all([
    db
      .select()
      .from(menuCategories)
      .where(eq(menuCategories.venueId, venue.id))
      .orderBy(asc(menuCategories.sortOrder)),
    db
      .select()
      .from(menuItems)
      .where(eq(menuItems.venueId, venue.id))
      .orderBy(asc(menuItems.sortOrder)),
    db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.venueId, venue.id))
      .orderBy(asc(paymentMethods.sortOrder)),
    db
      .select()
      .from(tableTags)
      .where(eq(tableTags.venueId, venue.id))
      .orderBy(asc(tableTags.createdAt)),
    db
      .select()
      .from(events)
      .where(and(eq(events.venueId, venue.id), gte(events.createdAt, prevWindowStart))),
    db
      .select()
      .from(suggestions)
      .where(eq(suggestions.venueId, venue.id))
      .orderBy(desc(suggestions.createdAt)),
    db
      .select()
      .from(hardwareOrders)
      .where(eq(hardwareOrders.venueId, venue.id))
      .orderBy(desc(hardwareOrders.createdAt)),
  ]);

  // Partition current vs previous window
  const currentEvents = recentEvents.filter((e) => e.createdAt >= windowStart);
  const prevEvents = recentEvents.filter(
    (e) => e.createdAt >= prevWindowStart && e.createdAt < windowStart
  );

  const countByType = (list: typeof recentEvents, type: string) =>
    list.filter((e) => e.eventType === type).length;

  const scans = countByType(currentEvents, 'tap_scan');
  const prevScans = countByType(prevEvents, 'tap_scan');
  const payCopies = countByType(currentEvents, 'pay_copy');
  const prevPayCopies = countByType(prevEvents, 'pay_copy');
  const wifiCopies = countByType(currentEvents, 'wifi_copy');
  const prevWifiCopies = countByType(prevEvents, 'wifi_copy');
  const itemClicks = countByType(currentEvents, 'item_click');
  const prevItemClicks = countByType(prevEvents, 'item_click');

  // Daily breakdown for StackedBars (NFC vs QR vs Direct, plus payCopies / wifiCopies)
  const dailyMap = new Map<
    string,
    { day: string; nfc: number; qr: number; payCopies: number; wifiCopies: number }
  >();
  for (const e of currentEvents) {
    const key = eatDayKey(e.createdAt);
    const row = dailyMap.get(key) ?? { day: key, nfc: 0, qr: 0, payCopies: 0, wifiCopies: 0 };
    if (e.eventType === 'tap_scan') {
      if (e.source === 'qr') row.qr += 1;
      else row.nfc += 1;
    } else if (e.eventType === 'pay_copy') {
      row.payCopies += 1;
    } else if (e.eventType === 'wifi_copy') {
      row.wifiCopies += 1;
    }
    dailyMap.set(key, row);
  }

  // EAT Peak-hours heatmap (dow 0-6, hour 0-23)
  const heatMap = new Map<string, { dow: number; hour: number; scans: number }>();
  for (const e of currentEvents) {
    if (e.eventType !== 'tap_scan') continue;
    const eatDate = new Date(e.createdAt + EAT_OFFSET_MS);
    const dow = eatDate.getUTCDay();
    const hour = eatDate.getUTCHours();
    const key = `${dow}-${hour}`;
    const cell = heatMap.get(key) ?? { dow, hour, scans: 0 };
    cell.scans += 1;
    heatMap.set(key, cell);
  }

  // Most-clicked menu items
  const itemById = new Map(items.map((it) => [it.id, it]));
  const itemClickCounts = new Map<string, number>();
  for (const e of currentEvents) {
    if (e.eventType === 'item_click' && e.itemId) {
      itemClickCounts.set(e.itemId, (itemClickCounts.get(e.itemId) ?? 0) + 1);
    }
  }
  const topItems = Array.from(itemClickCounts.entries())
    .map(([itemId, clicks]) => {
      const it = itemById.get(itemId);
      return {
        id: itemId,
        name: it?.name ?? 'Menu item',
        priceEtb: it?.priceEtb ?? 0,
        clicks,
      };
    })
    .sort((a, b) => b.clicks - a.clicks)
    .slice(0, 6);

  // Scans per table tag
  const tagCounts = new Map<string, number>();
  for (const e of currentEvents) {
    if (e.eventType === 'tap_scan' && e.tagId) {
      tagCounts.set(e.tagId, (tagCounts.get(e.tagId) ?? 0) + 1);
    }
  }
  const tagsWithScans = tags.map((t) => ({
    ...t,
    scans: tagCounts.get(t.id) ?? 0,
  }));

  const nfcScans = currentEvents.filter(
    (e) => e.eventType === 'tap_scan' && e.source !== 'qr'
  ).length;
  const qrScans = currentEvents.filter(
    (e) => e.eventType === 'tap_scan' && e.source === 'qr'
  ).length;

  return NextResponse.json({
    user,
    venue,
    categories: cats,
    items,
    paymentMethods: payments,
    tags: tagsWithScans,
    suggestions: allSuggestions,
    orders,
    analytics: {
      summary: {
        scans,
        nfcScans,
        qrScans,
        payCopies,
        wifiCopies,
        itemClicks,
      },
      previous: {
        scans: prevScans,
        payCopies: prevPayCopies,
        wifiCopies: prevWifiCopies,
        itemClicks: prevItemClicks,
      },
      daily: Array.from(dailyMap.values()).sort((a, b) => a.day.localeCompare(b.day)),
      heatmap: Array.from(heatMap.values()),
      topItems,
    },
  });
}
