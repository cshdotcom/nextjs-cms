import type { Metadata } from 'next';
import { db } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';
import { enforceRedirects } from '@/lib/redirects';

interface SlugPageLayoutProps {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}

/**
 * Server layout for CMS pages: the [slug] page is a client component, so SEO
 * metadata is generated here from the Page model.
 */
export async function generateMetadata({ params }: SlugPageLayoutProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const page = await db.page.findUnique({
      where: { slug },
      select: {
        title: true,
        description: true,
        keywords: true,
        ogImage: true,
        published: true,
        metaTitle: true,
        metaDescription: true,
        noIndex: true,
        noFollow: true,
      },
    });

    if (!page) {
      return { title: '页面不存在', robots: { index: false, follow: false } };
    }

    const siteUrl = await getSiteUrl();
    const title = page.metaTitle || page.title;
    const description =
      page.metaDescription || page.description || `${page.title} - ${siteUrl.replace(/^https?:\/\//, '')}`;
    const canonical = `${siteUrl}/${slug}`;

    return {
      title,
      description,
      keywords: page.keywords || undefined,
      alternates: { canonical },
      robots: {
        index: !page.noIndex && page.published,
        follow: !page.noFollow,
      },
      openGraph: {
        type: 'website',
        title,
        description,
        url: canonical,
        images: page.ogImage ? [{ url: page.ogImage }] : undefined,
      },
      twitter: {
        card: page.ogImage ? 'summary_large_image' : 'summary',
        title,
        description,
        images: page.ogImage ? [page.ogImage] : undefined,
      },
    };
  } catch {
    return { title: '页面' };
  }
}

export default async function SlugPageLayout({ children, params }: SlugPageLayoutProps) {
  // Enforce DB-managed redirects: most redirect source paths (e.g. /old-post)
  // are served by the [slug] route, so this is the natural enforcement point.
  const { slug } = await params;
  await enforceRedirects(`/${slug}`);

  return <>{children}</>;
}
