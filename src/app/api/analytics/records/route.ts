import { NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import type { NextRequest } from 'next/server';
import { Prisma } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const pageSize = parseInt(url.searchParams.get('pageSize') || '20');
    const pathFilter = url.searchParams.get('path') || '';
    const ipFilter = url.searchParams.get('ip') || '';
    const crawlerFilter = url.searchParams.get('crawler') || '';
    const dateFrom = url.searchParams.get('dateFrom') || '';
    const dateTo = url.searchParams.get('dateTo') || '';

    const where: Prisma.VisitRecordWhereInput = {};

    if (pathFilter) {
      where.path = { contains: pathFilter };
    }
    if (ipFilter) {
      where.ip = { contains: ipFilter };
    }
    if (crawlerFilter === 'true') {
      where.isCrawler = true;
    } else if (crawlerFilter === 'false') {
      where.isCrawler = false;
    }
    if (crawlerFilter && crawlerFilter !== 'true' && crawlerFilter !== 'false') {
      where.crawlerName = { contains: crawlerFilter };
    }

    const createdAt: Prisma.DateTimeFilter = {};
    if (dateFrom) {
      createdAt.gte = new Date(dateFrom);
    }
    if (dateTo) {
      const toDate = new Date(dateTo);
      toDate.setDate(toDate.getDate() + 1);
      createdAt.lt = toDate;
    }
    if (dateFrom || dateTo) {
      where.createdAt = createdAt;
    }

    const [records, total] = await Promise.all([
      db.visitRecord.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      db.visitRecord.count({ where }),
    ]);

    return NextResponse.json({
      records,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    });
  } catch (error) {
    console.error('Analytics records error:', error);
    return NextResponse.json({ error: '获取访问记录失败' }, { status: 500 });
  }
}
