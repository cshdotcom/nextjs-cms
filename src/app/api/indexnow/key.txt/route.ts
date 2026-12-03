import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

/**
 * GET /api/indexnow/key.txt
 * 
 * Serves the IndexNow API key as plain text.
 * Per the IndexNow protocol, the key verification file should be
 * accessible at https://domain.com/YOUR_KEY.txt and contain just
 * the API key as plain text.
 * 
 * This route maps to /api/indexnow/key.txt which serves the same
 * purpose. The keyLocation in IndexNow requests should point to:
 * {siteUrl}/api/indexnow/key.txt
 */
export async function GET() {
  try {
    const keyConfig = await db.siteConfig.findUnique({
      where: { key: 'indexnow_api_key' },
    });

    if (!keyConfig?.value) {
      return new NextResponse('Not Found', { status: 404 });
    }

    // Return the key as plain text - IndexNow protocol requires plain text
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
