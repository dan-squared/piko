import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';
import fs from 'node:fs';
import path from 'node:path';

const dbUrl = process.env.DATABASE_URL ?? 'file:./data/piko.db';

if (dbUrl.startsWith('file:')) {
  const filePath = dbUrl.replace(/^file:/, '');
  const dir = path.dirname(path.resolve(/*turbopackIgnore: true*/ process.cwd(), filePath));
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export const client = createClient({
  url: dbUrl,
  authToken: process.env.DATABASE_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });

let initPromise: Promise<void> | null = null;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user_idx ON sessions(user_id);

CREATE TABLE IF NOT EXISTS venues (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT 'Coffee · Kitchen · Pastries',
  cover_url TEXT NOT NULL DEFAULT '',
  logo_url TEXT NOT NULL DEFAULT '',
  accent_color TEXT NOT NULL DEFAULT '#E11D48',
  wifi_ssid TEXT NOT NULL DEFAULT '',
  wifi_password TEXT NOT NULL DEFAULT '',
  instagram_url TEXT NOT NULL DEFAULT '',
  tiktok_url TEXT NOT NULL DEFAULT '',
  facebook_url TEXT NOT NULL DEFAULT '',
  website_url TEXT NOT NULL DEFAULT '',
  google_review_url TEXT NOT NULL DEFAULT '',
  maps_url TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS venues_owner_idx ON venues(owner_id);

CREATE TABLE IF NOT EXISTS menu_categories (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS menu_cat_venue_idx ON menu_categories(venue_id);

CREATE TABLE IF NOT EXISTS menu_items (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES menu_categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  ingredients TEXT NOT NULL DEFAULT '',
  fasting INTEGER NOT NULL DEFAULT 0,
  price_etb INTEGER NOT NULL,
  image_url TEXT NOT NULL DEFAULT '',
  available INTEGER NOT NULL DEFAULT 1,
  popular INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS menu_items_venue_idx ON menu_items(venue_id);
CREATE INDEX IF NOT EXISTS menu_items_cat_idx ON menu_items(category_id);

CREATE TABLE IF NOT EXISTS payment_methods (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  provider TEXT NOT NULL,
  label TEXT NOT NULL,
  account_name TEXT NOT NULL,
  account_number TEXT NOT NULL,
  qr_image_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS pay_methods_venue_idx ON payment_methods(venue_id);

CREATE TABLE IF NOT EXISTS table_tags (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  code TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  tag_type TEXT NOT NULL DEFAULT 'edge_sticker',
  active INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS table_tags_venue_idx ON table_tags(venue_id);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  tag_id TEXT,
  event_type TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT 'nfc',
  item_id TEXT,
  meta TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS events_venue_ts_idx ON events(venue_id, created_at);
CREATE INDEX IF NOT EXISTS events_type_idx ON events(venue_id, event_type);
CREATE INDEX IF NOT EXISTS events_analytics_idx ON events(venue_id, created_at, event_type, source, tag_id, item_id);

CREATE TABLE IF NOT EXISTS suggestions (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  rating INTEGER NOT NULL DEFAULT 5,
  message TEXT NOT NULL,
  guest_contact TEXT NOT NULL DEFAULT '',
  resolved INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS suggestions_venue_idx ON suggestions(venue_id);

CREATE TABLE IF NOT EXISTS hardware_orders (
  id TEXT PRIMARY KEY,
  venue_id TEXT NOT NULL REFERENCES venues(id) ON DELETE CASCADE,
  edge_stickers_qty INTEGER NOT NULL DEFAULT 15,
  wooden_stands_qty INTEGER NOT NULL DEFAULT 1,
  plan TEXT NOT NULL DEFAULT 'starter_6m',
  total_etb INTEGER NOT NULL,
  delivery_address TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  payment_ref TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending_payment',
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS orders_venue_idx ON hardware_orders(venue_id);
`;

export function ensureDbReady(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      if (dbUrl.startsWith('file:')) {
        await client.execute('PRAGMA journal_mode = WAL;');
        await client.execute('PRAGMA synchronous = NORMAL;');
        await client.execute('PRAGMA busy_timeout = 5000;');
        await client.execute('PRAGMA foreign_keys = ON;');
        for (const pragma of [
          'PRAGMA cache_size = -16000;',
          'PRAGMA temp_store = MEMORY;',
          'PRAGMA mmap_size = 67108864;',
        ]) {
          try {
            await client.execute(pragma);
          } catch {
            // Optional performance PRAGMA; safe to skip on restricted filesystems
          }
        }
      }
      const statements = SCHEMA_SQL.split(';')
        .map((s) => s.trim())
        .filter(Boolean);
      for (const stmt of statements) {
        await client.execute(stmt);
      }
      // Idempotent column migrations for existing databases
      for (const col of [
        `ALTER TABLE venues ADD COLUMN facebook_url TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE venues ADD COLUMN website_url TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE venues ADD COLUMN google_review_url TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE menu_items ADD COLUMN ingredients TEXT NOT NULL DEFAULT ''`,
        `ALTER TABLE menu_items ADD COLUMN fasting INTEGER NOT NULL DEFAULT 0`,
      ]) {
        try {
          await client.execute(col);
        } catch {
          // Column already exists
        }
      }
      const { seedDemoVenueIfEmpty } = await import('./seed');
      await seedDemoVenueIfEmpty();
    })().catch((err) => {
      // Self-heal: never poison initPromise permanently on a transient cold-start error
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
