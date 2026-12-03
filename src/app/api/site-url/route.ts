import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const config = await db.siteConfig.findUnique({
      where: { key: 'site_url' },
    });
    const siteUrl = config?.value?.replace(/\/$/, '') || '';
    return NextResponse.json({ siteUrl });
  } catch (error) {
    console.error('Failed to fetch site URL:', error);
    return NextResponse.json({ siteUrl: '' }, { status: 500 });
  }
}
