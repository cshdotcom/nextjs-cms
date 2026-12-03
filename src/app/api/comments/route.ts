import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendNotification } from '@/lib/notify';

// ========== Spam Score Calculation ==========

async function calculateSpamScore(
  content: string,
  authorIp: string | null,
  authorEmail: string
): Promise<number> {
  let score = 0;

  // 1. Check number of links in content
  const linkCount = (content.match(/https?:\/\/[^\s]+/g) || []).length;
  if (linkCount >= 3) score += 3;
  else if (linkCount >= 2) score += 2;
  else if (linkCount >= 1) score += 1;

  // 2. Check for repeated characters/patterns (e.g., "aaaa", "!!!")
  if (/(.)\1{4,}/.test(content)) score += 2;

  // 3. Check content length
  if (content.length < 5) score += 2;
  else if (content.length > 5000) score += 1;

  // 4. Check IP frequency (multiple comments from same IP in 1 hour)
  if (authorIp) {
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentFromIp = await db.comment.count({
      where: {
        authorIp,
        createdAt: { gte: oneHourAgo },
      },
    });
    if (recentFromIp >= 5) score += 3;
    else if (recentFromIp >= 3) score += 2;
    else if (recentFromIp >= 2) score += 1;

    // 5. Check if IP is blacklisted
    const blocked = await db.ipBlacklist.findUnique({ where: { ip: authorIp } });
    if (blocked) score += 10; // Auto-spam
  }

  // 6. Check against spam keywords
  const spamKeywords = await db.spamKeyword.findMany();
  for (const kw of spamKeywords) {
    if (content.toLowerCase().includes(kw.keyword.toLowerCase())) {
      score += kw.score;
    }
  }

  return Math.min(10, score);
}

// Helper to get comment settings from SiteConfig
async function getCommentSettings(): Promise<{
  autoApprove: boolean;
  requireLogin: boolean;
  allowMarkdown: boolean;
}> {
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
    return {
      autoApprove: configMap.comment_auto_approve === 'true',
      requireLogin: configMap.comment_require_login === 'true',
      allowMarkdown: configMap.comment_allow_markdown !== 'false', // default true
    };
  } catch {
    return { autoApprove: false, requireLogin: false, allowMarkdown: true };
  }
}

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const pageSize = parseInt(searchParams.get('pageSize') || '20');
    const status = searchParams.get('status');
    const articleId = searchParams.get('articleId');
    const search = searchParams.get('search');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const ip = searchParams.get('ip');

    const skip = (page - 1) * pageSize;

    const where: Record<string, unknown> = {};

    // Only show top-level comments (no parentId) by default for threaded view
    const showThreaded = searchParams.get('threaded') !== 'false';
    if (showThreaded) {
      where.parentId = null;
    }

    if (status) {
      where.status = status;
    }

    if (articleId) {
      where.articleId = articleId;
    }

    if (search) {
      where.OR = [
        { content: { contains: search } },
        { authorName: { contains: search } },
        { authorEmail: { contains: search } },
      ];
    }

    if (ip) {
      where.authorIp = ip;
    }

    // Date range filter
    if (startDate || endDate) {
      const createdAt: Record<string, Date> = {};
      if (startDate) createdAt.gte = new Date(startDate);
      if (endDate) createdAt.lte = new Date(endDate);
      where.createdAt = createdAt;
    }

    const [comments, total] = await Promise.all([
      db.comment.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: 'desc' },
        include: {
          article: { select: { id: true, title: true, slug: true } },
          admin: { select: { id: true, name: true, username: true, avatar: true } },
          replies: {
            where: { status: 'approved' },
            include: {
              admin: { select: { id: true, name: true, username: true, avatar: true } },
              replies: {
                where: { status: 'approved' },
                include: {
                  admin: { select: { id: true, name: true, username: true, avatar: true } },
                },
                orderBy: { createdAt: 'asc' },
              },
            },
            orderBy: { createdAt: 'asc' },
          },
          _count: { select: { replies: true } },
        },
      }),
      db.comment.count({ where }),
    ]);

    return NextResponse.json({
      data: comments,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize),
      },
    });
  } catch (error) {
    console.error('Failed to fetch comments:', error);
    return NextResponse.json({ error: '获取评论列表失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    // Get comment settings
    const settings = await getCommentSettings();

    // Check if login is required
    let adminId: string | null = null;
    let isLoggedIn = false;
    try {
      const session = await getServerSession(authOptions);
      if (session?.user) {
        adminId = (session.user as { adminId?: string }).adminId || null;
        isLoggedIn = true;
      }
    } catch {
      // Not logged in
    }

    if (settings.requireLogin && !isLoggedIn) {
      return NextResponse.json({ error: '请先登录后发表评论' }, { status: 401 });
    }

    // Validate required fields
    if (!body.content) {
      return NextResponse.json({ error: '评论内容不能为空' }, { status: 400 });
    }

    // For logged-in users, auto-fill name/email from profile
    let authorName = body.authorName;
    let authorEmail = body.authorEmail || '';

    if (isLoggedIn && adminId) {
      const admin = await db.admin.findUnique({
        where: { id: adminId },
        select: { name: true, username: true, email: true },
      });
      if (admin) {
        authorName = admin.name || admin.username;
        authorEmail = admin.email || '';
      }
    }

    if (!authorName) {
      return NextResponse.json({ error: '请填写昵称' }, { status: 400 });
    }

    // Validate email if provided
    if (authorEmail) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(authorEmail)) {
        return NextResponse.json({ error: '邮箱格式不正确' }, { status: 400 });
      }
    }

    // Check if article exists and allows comments
    if (body.articleId) {
      const article = await db.article.findUnique({
        where: { id: body.articleId, deletedAt: null },
      });
      if (!article) {
        return NextResponse.json({ error: '文章不存在' }, { status: 404 });
      }
      if (!article.allowComment) {
        return NextResponse.json({ error: '该文章不允许评论' }, { status: 403 });
      }
    }

    // Validate parent comment if replying
    if (body.parentId) {
      const parentComment = await db.comment.findUnique({
        where: { id: body.parentId },
      });
      if (!parentComment) {
        return NextResponse.json({ error: '父评论不存在' }, { status: 404 });
      }
    }

    // Get IP from request headers
    const forwarded = request.headers.get('x-forwarded-for');
    const authorIp = forwarded ? forwarded.split(',')[0].trim() : null;
    const authorAgent = request.headers.get('user-agent') || null;

    // Check if IP is blacklisted
    if (authorIp) {
      const blocked = await db.ipBlacklist.findUnique({ where: { ip: authorIp } });
      if (blocked) {
        return NextResponse.json({ error: '您的IP已被禁止评论' }, { status: 403 });
      }
    }

    // Calculate spam score
    const spamScore = await calculateSpamScore(
      body.content,
      authorIp,
      authorEmail
    );

    // Determine status: admin comments auto-approve, or based on settings
    let status: string;
    if (isLoggedIn && adminId) {
      status = 'approved'; // Admin comments auto-approve
    } else if (spamScore >= 7) {
      status = 'spam';
    } else if (settings.autoApprove) {
      status = 'approved';
    } else {
      status = 'pending';
    }

    const comment = await db.comment.create({
      data: {
        content: body.content,
        authorName,
        authorEmail: authorEmail || 'anonymous@local',
        authorUrl: body.authorUrl || null,
        authorIp,
        authorAgent,
        spamScore,
        status,
        articleId: body.articleId || null,
        parentId: body.parentId || null,
        adminId,
      },
      include: {
        article: { select: { id: true, title: true, slug: true } },
        admin: { select: { id: true, name: true, username: true } },
        replies: true,
      },
    });

    // Send real-time notification to article author about new comment (fire-and-forget)
    const commentExcerpt = body.content.length > 50 ? body.content.slice(0, 50) + '...' : body.content;
    if (comment.articleId) {
      // Notify the article author
      const article = await db.article.findUnique({
        where: { id: comment.articleId },
        select: { authorId: true, title: true },
      });
      if (article && article.authorId !== adminId) {
        sendNotification({
          type: 'comment',
          title: '新评论',
          message: `${authorName} 评论了你的文章《${article.title}》: ${commentExcerpt}`,
          link: `/admin/comments?articleId=${comment.articleId}`,
          adminId: article.authorId,
        }).catch(() => { /* ignore notification errors */ });
      }
    }
    // Also broadcast to admins
    sendNotification({
      type: 'comment',
      title: '新评论',
      message: `${authorName}: ${commentExcerpt}`,
      link: comment.articleId ? `/admin/comments?articleId=${comment.articleId}` : '/admin/comments',
    }).catch(() => { /* ignore notification errors */ });

    return NextResponse.json({
      ...comment,
      _settings: {
        autoApprove: settings.autoApprove,
        requireLogin: settings.requireLogin,
        allowMarkdown: settings.allowMarkdown,
      },
    }, { status: 201 });
  } catch (error) {
    console.error('Failed to create comment:', error);
    return NextResponse.json({ error: '创建评论失败' }, { status: 500 });
  }
}
