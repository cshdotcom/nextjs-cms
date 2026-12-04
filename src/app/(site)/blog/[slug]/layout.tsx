import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';
import { enforceRedirects } from '@/lib/redirects';

interface BlogArticleLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Server layout for article pages: the page itself is a client component, so
 * all SEO metadata (title / description / OG / canonical) is generated here.
 */
export async function generateMetadata({ params }: BlogArticleLayoutProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const article = await db.article.findUnique({
      where: { slug },
      select: {
        title: true,
        excerpt: true,
        coverImage: true,
        published: true,
        publishedAt: true,
        updatedAt: true,
        metaTitle: true,
        metaDescription: true,
        metaKeywords: true,
        canonicalUrl: true,
        noIndex: true,
        noFollow: true,
        deletedAt: true,
        author: { select: { name: true, username: true } },
        tags: { select: { name: true } },
      },
    });

    if (!article || article.deletedAt) {
      return { title: '文章不存在' };
    }

    const siteUrl = await getSiteUrl();
    const title = article.metaTitle || article.title;
    const description =
      article.metaDescription ||
      article.excerpt ||
      `${article.title} - ${siteUrl.replace(/^https?:\/\//, '')}`;
    const canonical = article.canonicalUrl || `${siteUrl}/blog/${slug}`;

    const robots = {
      index: !article.noIndex && article.published,
      follow: !article.noFollow,
    };

    return {
      title,
      description,
      keywords: article.metaKeywords || undefined,
      alternates: { canonical },
      robots,
      openGraph: {
        type: 'article',
        title,
        description,
        url: canonical,
        images: article.coverImage ? [{ url: article.coverImage }] : undefined,
        publishedTime: article.publishedAt?.toISOString(),
        modifiedTime: article.updatedAt.toISOString(),
        authors: article.author ? [article.author.name || article.author.username] : undefined,
        tags: article.tags.length > 0 ? article.tags.map((t) => t.name) : undefined,
      },
      twitter: {
        card: article.coverImage ? 'summary_large_image' : 'summary',
        title,
        description,
        images: article.coverImage ? [article.coverImage] : undefined,
      },
    };
  } catch {
    return { title: '文章' };
  }
}

export default async function BlogArticleLayout({ children, params }: BlogArticleLayoutProps) {
  // Enforce DB-managed redirects for /blog/<slug> source paths
  const { slug } = await params;
  await enforceRedirects(`/blog/${slug}`);

  return <>{children}</>;
}
