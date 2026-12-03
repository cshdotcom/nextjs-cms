import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { checkIpBlocked, runWafCheck, getDefaultWafSettings } from '@/lib/waf';
import type { NextRequest } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
      || request.headers.get('x-real-ip')
      || 'unknown';

    // Check database-level IP blacklist
    const blockedIp = await db.ipBlacklist.findUnique({ where: { ip } });
    if (blockedIp) {
      return NextResponse.json({
        allowed: false,
        reason: 'IP在黑名单中',
        type: 'ip_blacklist',
        blocked: true,
      });
    }

    // Check in-memory WAF blocks
    const inMemoryBlock = checkIpBlocked(ip);
    if (!inMemoryBlock.allowed) {
      return NextResponse.json({
        allowed: false,
        reason: inMemoryBlock.reason,
        type: inMemoryBlock.type,
        blocked: true,
      });
    }

    // Check rate limiting and patterns
    const wafConfigRow = await db.siteConfig.findUnique({ where: { key: 'waf_settings' } });
    let wafSettings = getDefaultWafSettings();
    if (wafConfigRow?.value) {
      try {
        wafSettings = { ...getDefaultWafSettings(), ...JSON.parse(wafConfigRow.value) };
      } catch {
        // Use defaults
      }
    }

    const pathname = request.nextUrl.searchParams.get('path') || '/';
    const queryString = request.nextUrl.search || '';
    const wafResult = runWafCheck(ip, pathname, queryString, wafSettings);

    if (!wafResult.allowed) {
      return NextResponse.json({
        allowed: false,
        reason: wafResult.reason,
        type: wafResult.type,
        blocked: true,
      });
    }

    return NextResponse.json({
      allowed: true,
      blocked: false,
      ip,
    });
  } catch (error) {
    console.error('WAF check error:', error);
    // On error, allow the request through (fail open)
    return NextResponse.json({
      allowed: true,
      blocked: false,
      error: 'WAF检查失败',
    });
  }
}
