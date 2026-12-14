import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  name: text('name').notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: integer('created_at').notNull(),
});

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    expiresAt: integer('expires_at').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('sessions_user_idx').on(t.userId)]
);

export const venues = sqliteTable(
  'venues',
  {
    id: text('id').primaryKey(),
    ownerId: text('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull().unique(),
    name: text('name').notNull(),
    tagline: text('tagline').notNull().default('Coffee · Kitchen · Pastries'),
    coverUrl: text('cover_url').notNull().default(''),
    logoUrl: text('logo_url').notNull().default(''),
    accentColor: text('accent_color').notNull().default('#E11D48'),
    wifiSsid: text('wifi_ssid').notNull().default(''),
    wifiPassword: text('wifi_password').notNull().default(''),
    instagramUrl: text('instagram_url').notNull().default(''),
    tiktokUrl: text('tiktok_url').notNull().default(''),
    facebookUrl: text('facebook_url').notNull().default(''),
    websiteUrl: text('website_url').notNull().default(''),
    googleReviewUrl: text('google_review_url').notNull().default(''),
    mapsUrl: text('maps_url').notNull().default(''),
    phone: text('phone').notNull().default(''),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('venues_owner_idx').on(t.ownerId)]
);

export const menuCategories = sqliteTable(
  'menu_categories',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('menu_cat_venue_idx').on(t.venueId)]
);

export const menuItems = sqliteTable(
  'menu_items',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    categoryId: text('category_id')
      .notNull()
      .references(() => menuCategories.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    ingredients: text('ingredients').notNull().default(''),
    fasting: integer('fasting').notNull().default(0),
    priceEtb: integer('price_etb').notNull(),
    imageUrl: text('image_url').notNull().default(''),
    available: integer('available').notNull().default(1),
    popular: integer('popular').notNull().default(0),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [
    index('menu_items_venue_idx').on(t.venueId),
    index('menu_items_cat_idx').on(t.categoryId),
  ]
);

export const paymentMethods = sqliteTable(
  'payment_methods',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(), // 'telebirr' | 'cbe' | 'boa' | 'dashen' | 'awash' | 'other'
    label: text('label').notNull(),
    accountName: text('account_name').notNull(),
    accountNumber: text('account_number').notNull(),
    qrImageUrl: text('qr_image_url').notNull().default(''),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('pay_methods_venue_idx').on(t.venueId)]
);

export const tableTags = sqliteTable(
  'table_tags',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    code: text('code').notNull().unique(),
    label: text('label').notNull(),
    tagType: text('tag_type').notNull().default('edge_sticker'), // 'edge_sticker' | 'wooden_stand'
    active: integer('active').notNull().default(1),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('table_tags_venue_idx').on(t.venueId)]
);

export const events = sqliteTable(
  'events',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    tagId: text('tag_id'),
    eventType: text('event_type').notNull(), // 'tap_scan' | 'menu_open' | 'item_click' | 'pay_open' | 'pay_copy' | 'wifi_open' | 'wifi_copy' | 'suggestion_submit'
    source: text('source').notNull().default('nfc'), // 'nfc' | 'qr' | 'direct'
    itemId: text('item_id'),
    meta: text('meta'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('events_venue_ts_idx').on(t.venueId, t.createdAt),
    index('events_type_idx').on(t.venueId, t.eventType),
  ]
);

export const suggestions = sqliteTable(
  'suggestions',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    rating: integer('rating').notNull().default(5),
    message: text('message').notNull(),
    guestContact: text('guest_contact').notNull().default(''),
    resolved: integer('resolved').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('suggestions_venue_idx').on(t.venueId)]
);

export const hardwareOrders = sqliteTable(
  'hardware_orders',
  {
    id: text('id').primaryKey(),
    venueId: text('venue_id')
      .notNull()
      .references(() => venues.id, { onDelete: 'cascade' }),
    edgeStickersQty: integer('edge_stickers_qty').notNull().default(15),
    woodenStandsQty: integer('wooden_stands_qty').notNull().default(1),
    plan: text('plan').notNull().default('starter_6m'), // 'starter_6m' | 'annual_12m'
    totalEtb: integer('total_etb').notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    contactPhone: text('contact_phone').notNull(),
    paymentRef: text('payment_ref').notNull().default(''),
    status: text('status').notNull().default('pending_payment'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('orders_venue_idx').on(t.venueId)]
);
