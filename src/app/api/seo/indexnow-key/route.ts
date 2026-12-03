import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/seo/indexnow-key
 * 
 * Legacy endpoint - kept for backward compatibility.
 * Prefer using /api/indexnow/key.txt which follows the standard
 * IndexNow protocol format (key accessible at domain.com/key.txt).
 * 
 * This endpoint still serves the key as plain text.
 */
export async function GET() {
  try {
    const keyConfig = await db.siteConfig.findUnique({
      where: { key: 'indexnow_api_key' },
    });

    if (!keyConfig?.value) {
      return new NextResponse('Not Found', { status: 404 });
    }

    // Return the key as plain text (IndexNow requires this)
    return new NextResponse(keyConfig.value, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-cache',
      },
    });
  } catch (error) {
    console.error('IndexNow key verification error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
