import { NextResponse } from 'next/server';
import { client, ensureDbReady } from '@/db';

export async function GET() {
  try {
    await ensureDbReady();
    await client.execute('SELECT 1');
    return NextResponse.json(
      { ok: true, service: 'piko', timestamp: Date.now() },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch {
    return NextResponse.json(
      { ok: false, service: 'piko' },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
