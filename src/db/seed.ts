import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from './index';
import {
  users,
  venues,
  menuCategories,
  menuItems,
  paymentMethods,
  tableTags,
  events,
  suggestions,
} from './schema';
import { hashPassword } from '@/lib/auth-crypto';

export async function seedDemoVenueIfEmpty() {
  const existing = await db
    .select({ id: venues.id })
    .from(venues)
    .where(eq(venues.slug, 'buna-and-co'))
    .limit(1);

  if (existing.length > 0) return;

  const now = Date.now();
  const ownerId = 'usr_demo_buna';
  const venueId = 'ven_demo_buna';

  await db
    .insert(users)
    .values({
      id: ownerId,
      email: 'owner@buna.et',
      name: 'Hanna Tesfaye',
      passwordHash: hashPassword('piko1234'),
      createdAt: now - 14 * 86400_000,
    })
    .onConflictDoNothing();

  await db
    .insert(venues)
    .values({
      id: venueId,
      ownerId,
      slug: 'buna-and-co',
      name: 'Buna & Co.',
      tagline: 'Specialty Coffee · Bakery · All-Day Kitchen',
      coverUrl:
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
      logoUrl: '',
      accentColor: '#E11D48',
      wifiSsid: 'BunaAndCo_5G',
      wifiPassword: 'yirgacheffe2026',
      instagramUrl: 'https://instagram.com/bunaandco.et',
      tiktokUrl: 'https://tiktok.com/@bunaandco.et',
      mapsUrl: 'https://maps.google.com/?q=Bole+Addis+Ababa',
      phone: '+251 911 248 910',
      createdAt: now - 14 * 86400_000,
      updatedAt: now,
    })
    .onConflictDoNothing();

  const cats = [
    { id: 'cat_coffee', name: 'Specialty Coffee', sortOrder: 0 },
    { id: 'cat_iced', name: 'Iced & Cold Brew', sortOrder: 1 },
    { id: 'cat_kitchen', name: 'All-Day Kitchen', sortOrder: 2 },
    { id: 'cat_bakery', name: 'Fresh Bakery', sortOrder: 3 },
  ];

  for (const c of cats) {
    await db
      .insert(menuCategories)
      .values({ ...c, venueId })
      .onConflictDoNothing();
  }

  const items = [
    {
      id: 'item_macchiato',
      categoryId: 'cat_coffee',
      name: 'Addis Macchiato',
      description: 'Double ristretto pulled from washed Yirgacheffe, topped with velvety microfoam.',
      priceEtb: 140,
      imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 0,
    },
    {
      id: 'item_v60',
      categoryId: 'cat_coffee',
      name: 'Yirgacheffe V60 Pour Over',
      description: 'Floral jasmine, bergamot, and sweet peach notes brewed to order.',
      priceEtb: 220,
      imageUrl: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 1,
    },
    {
      id: 'item_cortado',
      categoryId: 'cat_coffee',
      name: 'Honey Cinnamon Cortado',
      description: 'Equal parts espresso and steamed milk with Tigray white honey.',
      priceEtb: 195,
      imageUrl: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 0,
      sortOrder: 2,
    },
    {
      id: 'item_iced_spanish',
      categoryId: 'cat_iced',
      name: 'Iced Spanish Latte',
      description: 'Chilled double espresso over sweetened condensed milk and crystal ice.',
      priceEtb: 290,
      imageUrl: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 0,
    },
    {
      id: 'item_cold_brew',
      categoryId: 'cat_iced',
      name: 'Guji 18-Hour Cold Brew',
      description: 'Slow-steeped natural Guji roast with dark chocolate and berry finish.',
      priceEtb: 240,
      imageUrl: 'https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 0,
      sortOrder: 1,
    },
    {
      id: 'item_avocado_toast',
      categoryId: 'cat_kitchen',
      name: 'Smashed Avocado & Poached Egg',
      description: 'Country sourdough, chili-lime avocado, two soft-poached eggs, toasted sesame.',
      priceEtb: 580,
      imageUrl: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 0,
    },
    {
      id: 'item_chechebsa',
      categoryId: 'cat_kitchen',
      name: 'Spiced Berbere Chechebsa',
      description: 'Warm flaky flatbread tossed in spiced kibbeh, served with organic honey & yogurt.',
      priceEtb: 490,
      imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 1,
    },
    {
      id: 'item_croissant',
      categoryId: 'cat_bakery',
      name: 'Almond Butter Croissant',
      description: 'Twice-baked French butter croissant filled with toasted almond frangipane.',
      priceEtb: 310,
      imageUrl: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80',
      available: 1,
      popular: 1,
      sortOrder: 0,
    },
    {
      id: 'item_cardamom_bun',
      categoryId: 'cat_bakery',
      name: 'Korerima Cardamom Knot',
      description: 'Soft brioche twisted with freshly ground Ethiopian korerima and pearl sugar.',
      priceEtb: 250,
      imageUrl: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80',
      available: 0,
      popular: 0,
      sortOrder: 1,
    },
  ];

  for (const item of items) {
    await db
      .insert(menuItems)
      .values({ ...item, venueId })
      .onConflictDoNothing();
  }

  const payments = [
    {
      id: 'pay_telebirr',
      provider: 'telebirr',
      label: 'Telebirr',
      accountName: 'BUNA AND CO COFFEE PLC',
      accountNumber: '0911248910',
      qrImageUrl: '',
      sortOrder: 0,
    },
    {
      id: 'pay_cbe',
      provider: 'cbe',
      label: 'Commercial Bank of Ethiopia',
      accountName: 'BUNA AND CO COFFEE PLC',
      accountNumber: '1000482910472',
      qrImageUrl: '',
      sortOrder: 1,
    },
    {
      id: 'pay_boa',
      provider: 'boa',
      label: 'Bank of Abyssinia',
      accountName: 'HANNA TESFAYE BEKELE',
      accountNumber: '148920314',
      qrImageUrl: '',
      sortOrder: 2,
    },
  ];

  for (const p of payments) {
    await db
      .insert(paymentMethods)
      .values({ ...p, venueId })
      .onConflictDoNothing();
  }

  const tags = [
    { id: 'tag_t1', code: '8392', label: 'Table 1 · Window', tagType: 'edge_sticker' },
    { id: 'tag_t2', code: '8393', label: 'Table 2 · Patio', tagType: 'edge_sticker' },
    { id: 'tag_t3', code: '8394', label: 'Table 3 · Center', tagType: 'edge_sticker' },
    { id: 'tag_t4', code: '8395', label: 'Table 4 · Lounge', tagType: 'edge_sticker' },
    { id: 'tag_t5', code: '8396', label: 'Table 5 · Bar', tagType: 'edge_sticker' },
    { id: 'tag_counter', code: '8397', label: 'Cashier Counter', tagType: 'wooden_stand' },
  ];

  for (const t of tags) {
    await db
      .insert(tableTags)
      .values({ ...t, venueId, active: 1, createdAt: now - 14 * 86400_000 })
      .onConflictDoNothing();
  }

  // Deterministic 14-day passive analytics dataset (realistic Addis coffee-shop traffic in EAT)
  const dayCounts = [28, 34, 31, 42, 54, 68, 62, 36, 41, 47, 52, 64, 79, 58];
  const peakHours = [8, 9, 10, 10, 11, 12, 13, 14, 15, 16, 16, 17, 18, 19];
  const itemIds = [
    'item_macchiato',
    'item_macchiato',
    'item_iced_spanish',
    'item_iced_spanish',
    'item_avocado_toast',
    'item_v60',
    'item_chechebsa',
    'item_croissant',
    'item_cold_brew',
  ];
  const tagIds = tags.map((t) => t.id);

  const eventRows: Array<typeof events.$inferInsert> = [];
  const DAY_MS = 86400_000;

  for (let d = 13; d >= 0; d--) {
    const baseDayMs = now - d * DAY_MS;
    const count = dayCounts[13 - d];
    for (let i = 0; i < count; i++) {
      const hourEat = peakHours[(i * 7 + d * 3) % peakHours.length];
      // Convert EAT (UTC+3) hour into UTC timestamp on that day
      const date = new Date(baseDayMs);
      date.setUTCHours((hourEat - 3 + 24) % 24, (i * 11) % 60, 0, 0);
      const ts = Math.min(now - 60_000, date.getTime());
      const tagId = tagIds[(i + d) % tagIds.length];
      const source = i % 3 === 0 ? 'qr' : 'nfc';

      eventRows.push({
        id: `evt_s_${d}_${i}`,
        venueId,
        tagId,
        eventType: 'tap_scan',
        source,
        itemId: null,
        meta: null,
        createdAt: ts,
      });

      if (i % 2 === 0) {
        eventRows.push({
          id: `evt_m_${d}_${i}`,
          venueId,
          tagId,
          eventType: 'item_click',
          source,
          itemId: itemIds[(i + d * 2) % itemIds.length],
          meta: null,
          createdAt: ts + 18_000,
        });
      }

      if (i % 3 === 1) {
        eventRows.push({
          id: `evt_p_${d}_${i}`,
          venueId,
          tagId,
          eventType: 'pay_copy',
          source,
          itemId: null,
          meta: i % 2 === 0 ? 'telebirr' : 'cbe',
          createdAt: ts + 45_000,
        });
      }

      if (i % 4 === 0) {
        eventRows.push({
          id: `evt_w_${d}_${i}`,
          venueId,
          tagId,
          eventType: 'wifi_copy',
          source,
          itemId: null,
          meta: null,
          createdAt: ts + 9_000,
        });
      }
    }
  }

  // Insert in chunks of 100
  for (let i = 0; i < eventRows.length; i += 100) {
    await db.insert(events).values(eventRows.slice(i, i + 100)).onConflictDoNothing();
  }

  const demoSuggestions = [
    {
      id: 'sug_1',
      venueId,
      rating: 5,
      message: 'Loved the Iced Spanish Latte and how fast it was to copy the Telebirr number without flagging down a waiter!',
      guestContact: '',
      resolved: 0,
      createdAt: now - 5 * 3600_000,
    },
    {
      id: 'sug_2',
      venueId,
      rating: 4,
      message: 'Patio Wi-Fi signal drops a bit near Table 2, otherwise amazing coffee and croissants.',
      guestContact: '0912-340-881',
      resolved: 0,
      createdAt: now - 26 * 3600_000,
    },
    {
      id: 'sug_3',
      venueId,
      rating: 5,
      message: 'Please bring back the Korerima Cardamom Knot in the afternoons too!',
      guestContact: '',
      resolved: 1,
      createdAt: now - 72 * 3600_000,
    },
  ];

  for (const s of demoSuggestions) {
    await db.insert(suggestions).values(s).onConflictDoNothing();
  }
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}
