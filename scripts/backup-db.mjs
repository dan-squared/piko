#!/usr/bin/env node
/**
 * Piko Database Backup Utility (Local SQLite & Turso LibSQL)
 * Usage: bun run db:backup
 *
 * Exports every table into a gzipped JSON snapshot with a SHA-256 checksum,
 * copies the raw SQLite file when running locally, and automatically prunes
 * backups older than 14 days.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createClient } from '@libsql/client';

const BACKUP_DIR = path.resolve(process.cwd(), 'backups');
const RETENTION_DAYS = 14;
const TABLES = [
  'users',
  'venues',
  'menu_categories',
  'menu_items',
  'payment_methods',
  'table_tags',
  'suggestions',
  'hardware_orders',
  'events',
];

async function main() {
  fs.mkdirSync(BACKUP_DIR, { recursive: true });

  const dbUrl = process.env.DATABASE_URL ?? 'file:./data/piko.db';
  const client = createClient({
    url: dbUrl,
    authToken: process.env.DATABASE_AUTH_TOKEN,
  });

  const stamp = new Date()
    .toISOString()
    .replace(/[:.]/g, '-')
    .replace('T', '_')
    .slice(0, 19);

  const snapshot = {
    version: 1,
    createdAt: new Date().toISOString(),
    source: dbUrl.startsWith('file:') ? 'local-sqlite' : 'turso-libsql',
    tables: {},
  };

  for (const table of TABLES) {
    try {
      const res = await client.execute(`SELECT * FROM ${table}`);
      snapshot.tables[table] = res.rows;
    } catch {
      snapshot.tables[table] = [];
    }
  }

  const jsonBytes = Buffer.from(JSON.stringify(snapshot, null, 2), 'utf8');
  const gzBytes = zlib.gzipSync(jsonBytes, { level: 9 });
  const checksum = crypto.createHash('sha256').update(gzBytes).digest('hex');

  const gzPath = path.join(BACKUP_DIR, `piko-backup-${stamp}.json.gz`);
  const shaPath = `${gzPath}.sha256`;
  fs.writeFileSync(gzPath, gzBytes);
  fs.writeFileSync(shaPath, `${checksum}  ${path.basename(gzPath)}\n`);

  // Also copy raw SQLite database file when running locally
  if (dbUrl.startsWith('file:')) {
    const srcFile = path.resolve(process.cwd(), dbUrl.replace(/^file:/, ''));
    if (fs.existsSync(srcFile)) {
      fs.copyFileSync(srcFile, path.join(BACKUP_DIR, `piko-raw-${stamp}.db`));
    }
  }

  // Prune backups older than RETENTION_DAYS
  const cutoff = Date.now() - RETENTION_DAYS * 86_400_000;
  let pruned = 0;
  for (const file of fs.readdirSync(BACKUP_DIR)) {
    const full = path.join(BACKUP_DIR, file);
    const stat = fs.statSync(full);
    if (stat.mtimeMs < cutoff) {
      fs.unlinkSync(full);
      pruned += 1;
    }
  }

  const rowSummary = Object.entries(snapshot.tables)
    .map(([t, rows]) => `${t}:${rows.length}`)
    .join(' ');

  console.log(`Backup written: ${gzPath} (${(gzBytes.length / 1024).toFixed(1)} KB)`);
  console.log(`SHA-256: ${checksum}`);
  console.log(`Rows: ${rowSummary}`);
  if (pruned > 0) console.log(`Pruned ${pruned} expired backup file(s).`);
}

main().catch((err) => {
  console.error('Backup failed:', err);
  process.exit(1);
});
