import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getDashboardPayload } from '@/lib/dashboard-data';

export async function GET(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const url = new URL(req.url);
  const rangeParam = url.searchParams.get('range') ?? '14d';

  const payload = await getDashboardPayload(user, rangeParam);
  if (!payload) return NextResponse.json({ error: 'Venue not found' }, { status: 404 });

  return NextResponse.json(payload);
}
