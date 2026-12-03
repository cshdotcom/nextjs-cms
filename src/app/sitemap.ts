import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';

type ChangeFrequency = 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';

async function getSiteConfigValue(key: string): Promise<string | null> {
  try {
    const config = await db.siteConfig.findUnique({ where: { key } });
    return config?.value || null;
  } catch {
    return null;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    const siteUrl = await getSiteUrl();

    // Get sitemap config
    const changefreq = (await getSiteConfigValue('sitemap_changefreq')) || 'monthly';
    const priorityArticles = parseFloat((await getSiteConfigValue('sitemap_priority_articles')) || '0.8');
    const priorityPages = parseFloat((await getSiteConfigValue('sitemap_priority_pages')) || '0.8');
    const priorityCategories = parseFloat((await getSiteConfigValue('sitemap_priority_categories')) || '0.6');
    const priorityTags = parseFloat((await getSiteConfigValue('sitemap_priority_tags')) || '0.5');

    // Static pages
    const staticEntries: MetadataRoute.Sitemap = [
      {
        url: siteUrl,
        lastModified: new Date(),
        changeFrequency: 'weekly' as ChangeFrequency,
        priority: 1,
      },
      {
        url: `${siteUrl}/blog`,
        lastModified: new Date(),
        changeFrequency: 'daily' as ChangeFrequency,
        priority: 0.9,
      },
      {
        url: `${siteUrl}/archive`,
        lastModified: new Date(),
        changeFrequency: 'weekly' as ChangeFrequency,
        priority: 0.7,
      },
    ];

    // Published pages (respect noIndex)
    const pages = await db.page.findMany({
      where: { published: true, noIndex: false },
      select: { slug: true, updatedAt: true },
      orderBy: { updatedAt: 'desc' },
    });

    const pageEntries: MetadataRoute.Sitemap = pages
      .filter((p) => p.slug !== 'home')
      .map((page) => ({
        url: `${siteUrl}/${page.slug}`,
        lastModified: page.updatedAt,
        changeFrequency: changefreq as ChangeFrequency,
        priority: priorityPages,
      }));

    // Published articles (respect noIndex)
    const articles = await db.article.findMany({
      where: { published: true, deletedAt: null, noIndex: false },
      select: { slug: true, publishedAt: true, updatedAt: true },
      orderBy: { publishedAt: 'desc' },
    });

    const articleEntries: MetadataRoute.Sitemap = articles.map((article) => ({
      url: `${siteUrl}/blog/${article.slug}`,
      lastModified: article.updatedAt,
      changeFrequency: changefreq as ChangeFrequency,
      priority: priorityArticles,
    }));

    // Categories
    const categories = await db.category.findMany({
      select: { slug: true, updatedAt: true },
    });

    const categoryEntries: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${siteUrl}/category/${cat.slug}`,
      lastModified: cat.updatedAt,
      changeFrequency: 'weekly' as ChangeFrequency,
      priority: priorityCategories,
    }));

    // Tags
    const tags = await db.tag.findMany({
      select: { slug: true, updatedAt: true },
    });

    const tagEntries: MetadataRoute.Sitemap = tags.map((tag) => ({
      url: `${siteUrl}/tag/${tag.slug}`,
      lastModified: tag.updatedAt,
      changeFrequency: 'weekly' as ChangeFrequency,
      priority: priorityTags,
    }));

    // Author profiles
    const admins = await db.admin.findMany({
      where: { username: { not: '' } },
      select: { username: true, updatedAt: true },
    });

    const authorEntries: MetadataRoute.Sitemap = admins.map((admin) => ({
      url: `${siteUrl}/author/${admin.username}`,
      lastModified: admin.updatedAt,
      changeFrequency: 'monthly' as ChangeFrequency,
      priority: 0.4,
    }));

    return [
      ...staticEntries,
      ...pageEntries,
      ...articleEntries,
      ...categoryEntries,
      ...tagEntries,
      ...authorEntries,
    ];
  } catch (error) {
    console.error('Failed to generate dynamic sitemap:', error);
    return [
      {
        url: 'https://zhiling.tech',
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 1,
      },
    ];
  }
}
