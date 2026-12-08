import { NextResponse } from 'next/server';
import { isOfflineMode, offlineNeedsInitialSetup } from '@/lib/storage/offline-store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const offline = isOfflineMode();
  return NextResponse.json(
    {
      ok: true,
      mode: offline ? 'offline' : 'cloud',
      needsInitialSetup: offline ? offlineNeedsInitialSetup() : false,
      ts: new Date().toISOString(),
    },
    { status: 200 }
  );
}
