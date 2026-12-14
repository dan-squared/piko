import { asc, desc, eq } from 'drizzle-orm';
import { client, db, ensureDbReady } from '@/db';
import {
  menuCategories,
  menuItems,
  paymentMethods,
  tableTags,
  suggestions,
} from '@/db/schema';
import { getPrimaryVenueForUser, type SessionUser } from '@/lib/auth';

const DAY_MS = 86400_000;
const EAT_OFFSET_MS = 3 * 3600_000; // Addis Ababa (UTC+3)

export type DashboardRange = 'today' | '7d' | '14d' | '30d';

export async function getDashboardPayload(user: SessionUser, rangeParam: string = '14d') {
  await ensureDbReady();
  const venue = await getPrimaryVenueForUser(user.userId);
  if (!venue) return null;

  const days =
    rangeParam === 'today' ? 1 : rangeParam === '7d' ? 7 : rangeParam === '30d' ? 30 : 14;

  const now = Date.now();
  const windowStart = now - days * DAY_MS;
  const prevWindowStart = windowStart - days * DAY_MS;

  // All reads + SQL-side covering-index aggregations execute in parallel.
  // Returns ~100 aggregated rows total even with 1,000,000+ raw events.
  const [
    cats,
    items,
    payments,
    tags,
    allSuggestions,
    summaryRes,
    dailyRes,
    heatmapRes,
    topItemsRes,
    tagCountsRes,
  ] = await Promise.all([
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
      .from(suggestions)
      .where(eq(suggestions.venueId, venue.id))
      .orderBy(desc(suggestions.createdAt)),
    // 1. Single-row current + previous window summary
    client.execute({
      sql: `
        SELECT
          SUM(CASE WHEN created_at >= ? AND event_type = 'tap_scan' THEN 1 ELSE 0 END) AS scans,
          SUM(CASE WHEN created_at >= ? AND event_type = 'tap_scan' AND source != 'qr' THEN 1 ELSE 0 END) AS nfc_scans,
          SUM(CASE WHEN created_at >= ? AND event_type = 'tap_scan' AND source = 'qr' THEN 1 ELSE 0 END) AS qr_scans,
          SUM(CASE WHEN created_at >= ? AND event_type = 'pay_copy' THEN 1 ELSE 0 END) AS pay_copies,
          SUM(CASE WHEN created_at >= ? AND event_type = 'wifi_copy' THEN 1 ELSE 0 END) AS wifi_copies,
          SUM(CASE WHEN created_at >= ? AND event_type = 'item_click' THEN 1 ELSE 0 END) AS item_clicks,
          SUM(CASE WHEN created_at < ? AND event_type = 'tap_scan' THEN 1 ELSE 0 END) AS prev_scans,
          SUM(CASE WHEN created_at < ? AND event_type = 'pay_copy' THEN 1 ELSE 0 END) AS prev_pay_copies,
          SUM(CASE WHEN created_at < ? AND event_type = 'wifi_copy' THEN 1 ELSE 0 END) AS prev_wifi_copies,
          SUM(CASE WHEN created_at < ? AND event_type = 'item_click' THEN 1 ELSE 0 END) AS prev_item_clicks
        FROM events
        WHERE venue_id = ? AND created_at >= ?
      `,
      args: [
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        windowStart,
        venue.id,
        prevWindowStart,
      ],
    }),
    // 2. Daily EAT breakdown (at most 30 rows)
    client.execute({
      sql: `
        SELECT
          strftime('%Y-%m-%d', (created_at + ?) / 1000, 'unixepoch') AS day,
          SUM(CASE WHEN event_type = 'tap_scan' AND source != 'qr' THEN 1 ELSE 0 END) AS nfc,
          SUM(CASE WHEN event_type = 'tap_scan' AND source = 'qr' THEN 1 ELSE 0 END) AS qr,
          SUM(CASE WHEN event_type = 'pay_copy' THEN 1 ELSE 0 END) AS pay_copies,
          SUM(CASE WHEN event_type = 'wifi_copy' THEN 1 ELSE 0 END) AS wifi_copies
        FROM events
        WHERE venue_id = ? AND created_at >= ?
        GROUP BY day
        ORDER BY day ASC
      `,
      args: [EAT_OFFSET_MS, venue.id, windowStart],
    }),
    // 3. EAT Peak-hours heatmap (at most 168 rows)
    client.execute({
      sql: `
        SELECT
          CAST(strftime('%w', (created_at + ?) / 1000, 'unixepoch') AS INTEGER) AS dow,
          CAST(strftime('%H', (created_at + ?) / 1000, 'unixepoch') AS INTEGER) AS hour,
          COUNT(*) AS scans
        FROM events
        WHERE venue_id = ? AND created_at >= ? AND event_type = 'tap_scan'
        GROUP BY dow, hour
      `,
      args: [EAT_OFFSET_MS, EAT_OFFSET_MS, venue.id, windowStart],
    }),
    // 4. Top 6 most-clicked items
    client.execute({
      sql: `
        SELECT item_id, COUNT(*) AS clicks
        FROM events
        WHERE venue_id = ? AND created_at >= ? AND event_type = 'item_click' AND item_id IS NOT NULL
        GROUP BY item_id
        ORDER BY clicks DESC
        LIMIT 6
      `,
      args: [venue.id, windowStart],
    }),
    // 5. Scans per table tag
    client.execute({
      sql: `
        SELECT tag_id, COUNT(*) AS scans
        FROM events
        WHERE venue_id = ? AND created_at >= ? AND event_type = 'tap_scan' AND tag_id IS NOT NULL
        GROUP BY tag_id
      `,
      args: [venue.id, windowStart],
    }),
  ]);

  const s = summaryRes.rows[0] ?? {};
  const num = (v: unknown) => {
    if (v == null) return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  };

  const daily = dailyRes.rows
    .filter((r) => r.day != null)
    .map((r) => ({
      day: String(r.day),
      nfc: num(r.nfc),
      qr: num(r.qr),
      payCopies: num(r.pay_copies),
      wifiCopies: num(r.wifi_copies),
    }));

  const heatmap = heatmapRes.rows
    .filter((r) => r.dow != null && r.hour != null)
    .map((r) => ({
      dow: num(r.dow),
      hour: num(r.hour),
      scans: num(r.scans),
    }));

  const itemById = new Map(items.map((it) => [it.id, it]));
  const topItems = topItemsRes.rows.map((r) => {
    const itemId = String(r.item_id);
    const it = itemById.get(itemId);
    return {
      id: itemId,
      name: it?.name ?? 'Menu item',
      priceEtb: it?.priceEtb ?? 0,
      clicks: num(r.clicks),
    };
  });

  const tagCounts = new Map<string, number>();
  for (const r of tagCountsRes.rows) {
    tagCounts.set(String(r.tag_id), num(r.scans));
  }
  const tagsWithScans = tags.map((t) => ({
    ...t,
    tagType: t.tagType as 'edge_sticker' | 'wooden_stand',
    scans: tagCounts.get(t.id) ?? 0,
  }));

  return {
    user,
    venue,
    categories: cats,
    items,
    paymentMethods: payments,
    tags: tagsWithScans,
    suggestions: allSuggestions,
    analytics: {
      summary: {
        scans: num(s.scans),
        nfcScans: num(s.nfc_scans),
        qrScans: num(s.qr_scans),
        payCopies: num(s.pay_copies),
        wifiCopies: num(s.wifi_copies),
        itemClicks: num(s.item_clicks),
      },
      previous: {
        scans: num(s.prev_scans),
        payCopies: num(s.prev_pay_copies),
        wifiCopies: num(s.prev_wifi_copies),
        itemClicks: num(s.prev_item_clicks),
      },
      daily,
      heatmap,
      topItems,
    },
  };
}

export type DashboardPayload = NonNullable<Awaited<ReturnType<typeof getDashboardPayload>>>;
