import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  const result = {
    dbAccessible: false,
    adminExists: false,
    nextauthUrl: process.env.NEXTAUTH_URL || 'not set',
    timestamp: new Date().toISOString(),
  };

  try {
    // Test database accessibility
    await db.$queryRaw`SELECT 1`;
    result.dbAccessible = true;

    // Check if admin account exists (without exposing details)
    const adminCount = await db.admin.count();
    result.adminExists = adminCount > 0;
  } catch (error) {
    console.error('Auth status check failed:', error);
    result.dbAccessible = false;
    result.adminExists = false;
  }

  return NextResponse.json(result);
}
