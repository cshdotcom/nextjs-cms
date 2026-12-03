import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const [articleCount, categoryCount, tagCount, totalVisits] = await Promise.all([
      db.article.count({ where: { published: true, deletedAt: null } }),
      db.category.count(),
      db.tag.count(),
      db.visitRecord.count(),
    ]);

    return NextResponse.json({
      articleCount,
      categoryCount,
      tagCount,
      totalVisits,
    });
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    return NextResponse.json(
      { articleCount: 0, categoryCount: 0, tagCount: 0, totalVisits: 0 },
      { status: 200 }
    );
  }
}
