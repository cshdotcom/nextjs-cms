import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

// POST: Rollback to a specific version
export async function POST(
  _request: Request,
  { params }: { params: Promise<{ versionId: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    const { versionId } = await params;

    // Find the version
    const version = await db.articleVersion.findUnique({
      where: { id: versionId },
    });

    if (!version) {
      return NextResponse.json({ error: '版本不存在' }, { status: 404 });
    }

    // Find the current article
    const article = await db.article.findUnique({
      where: { id: version.articleId },
    });

    if (!article) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    // Save current state as a new version before rolling back
    const latestVersion = await db.articleVersion.findFirst({
      where: { articleId: version.articleId },
      orderBy: { version: 'desc' },
    });

    const nextVersion = (latestVersion?.version || 0) + 1;

    await db.articleVersion.create({
      data: {
        articleId: version.articleId,
        version: nextVersion,
        title: article.title,
        content: article.content,
        excerpt: article.excerpt,
        changeNote: `回滚前自动保存 (回滚到 v${version.version})`,
        authorId: adminId!,
      },
    });

    // Rollback: update article with version data
    const updatedArticle = await db.article.update({
      where: { id: version.articleId },
      data: {
        title: version.title,
        content: version.content,
        excerpt: version.excerpt,
      },
      include: {
        author: { select: { id: true, name: true, username: true, avatar: true } },
        category: true,
        tags: true,
        blocks: { orderBy: { order: 'asc' } },
        customFields: true,
      },
    });

    // Log
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'article',
        action: 'version_rollback',
        message: `回滚文章 "${article.title}" 到 v${version.version}`,
        userId: adminId,
        metadata: JSON.stringify({ versionId, version: version.version }),
      },
    });

    return NextResponse.json(updatedArticle);
  } catch (error) {
    console.error('Failed to rollback version:', error);
    return NextResponse.json({ error: '回滚版本失败' }, { status: 500 });
  }
}
