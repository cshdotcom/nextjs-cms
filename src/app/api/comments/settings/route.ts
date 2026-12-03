import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

// Public endpoint - returns comment settings for frontend use
export async function GET() {
  try {
    const configs = await db.siteConfig.findMany({
      where: {
        key: { in: ['comment_auto_approve', 'comment_require_login', 'comment_allow_markdown'] },
      },
    });
    const configMap: Record<string, string> = {};
    for (const c of configs) {
      configMap[c.key] = c.value;
    }

    return NextResponse.json({
      autoApprove: configMap.comment_auto_approve === 'true',
      requireLogin: configMap.comment_require_login === 'true',
      allowMarkdown: configMap.comment_allow_markdown !== 'false', // default true
    });
  } catch (error) {
    console.error('Failed to fetch comment settings:', error);
    return NextResponse.json({
      autoApprove: false,
      requireLogin: false,
      allowMarkdown: true,
    });
  }
}
