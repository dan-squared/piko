import { NextResponse } from 'next/server';

/**
 * Apple App Site Association (AASA) manifest.
 * Keeps every physical Piko NFC/QR tag (`/t/*`) future-ready for an iOS App Clip
 * in V2 without replacing a single sticker.
 */
export async function GET() {
  const teamId = process.env.APPLE_TEAM_ID ?? 'TEAMID';
  const bundleId = process.env.APPLE_BUNDLE_ID ?? 'et.piko.app';

  return NextResponse.json(
    {
      applinks: {
        details: [
          {
            appIDs: [`${teamId}.${bundleId}`],
            components: [{ '/': '/t/*' }, { '/': '/v/*' }],
          },
        ],
      },
      appclips: {
        apps: [`${teamId}.${bundleId}.Clip`],
      },
    },
    {
      headers: {
        'Content-Type': 'application/json',
        'Cache-Control': 'public, max-age=3600',
      },
    }
  );
}
