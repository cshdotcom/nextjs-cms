import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

async function calculateSpamScore(
  content: string,
  authorIp: string | null,
  authorEmail: string
): Promise<number> {
  let score = 0;

  // 1. Check number of links
  const linkCount = (content.match(/https?:\/\/[^\s]+/g) || []).length;
  if (linkCount >= 3) score += 3;
  else if (linkCount >= 2) score += 2;
  else if (linkCount >= 1) score += 1;

  // 2. Check for repeated characters
  if (/(.)\1{4,}/.test(content)) score += 2;

  // 3. Check content length
  if (content.length < 5) score += 2;
  else if (content.length > 5000) score += 1;

  // 4. Check IP frequency
  if (authorIp) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentFromIp = await db.comment.count({
      where: { authorIp, createdAt: { gte: oneHourAgo } },
    });
    if (recentFromIp >= 5) score += 3;
    else if (recentFromIp >= 3) score += 2;
    else if (recentFromIp >= 2) score += 1;

    // 5. Check IP blacklist
    const blocked = await db.ipBlacklist.findUnique({ where: { ip: authorIp } });
    if (blocked) score += 10;
  }

  // 6. Check spam keywords
  const spamKeywords = await db.spamKeyword.findMany();
  for (const kw of spamKeywords) {
    if (content.toLowerCase().includes(kw.keyword.toLowerCase())) {
      score += kw.score;
    }
  }

  return Math.min(10, score);
}

export async function POST() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    // Get all pending comments
    const pendingComments = await db.comment.findMany({
      where: { status: 'pending' },
      select: { id: true, content: true, authorIp: true, authorEmail: true },
    });

    let updated = 0;
    let flaggedAsSpam = 0;

    for (const comment of pendingComments) {
      const newScore = await calculateSpamScore(
        comment.content,
        comment.authorIp,
        comment.authorEmail
      );

      const newStatus = newScore >= 7 ? 'spam' : 'pending';

      await db.comment.update({
        where: { id: comment.id },
        data: { spamScore: newScore, status: newStatus },
      });

      updated++;
      if (newStatus === 'spam') flaggedAsSpam++;
    }

    return NextResponse.json({
      message: `已重新分析 ${updated} 条评论`,
      updated,
      flaggedAsSpam,
    });
  } catch (error) {
    console.error('Failed to batch spam analyze:', error);
    return NextResponse.json({ error: '批量分析失败' }, { status: 500 });
  }
}
