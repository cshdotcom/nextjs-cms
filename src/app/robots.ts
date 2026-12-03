import type { MetadataRoute } from 'next';
import { db } from '@/lib/db';
import { getSiteUrl } from '@/lib/site-url';

async function getSiteConfigValue(key: string): Promise<string | null> {
  try {
    const config = await db.siteConfig.findUnique({ where: { key } });
    return config?.value || null;
  } catch {
    return null;
  }
}

export default async function robots(): Promise<MetadataRoute.Robots> {
  try {
    const siteUrl = await getSiteUrl();

    // Read robots.txt configuration from site settings
    const allowCrawling = (await getSiteConfigValue('robots_allow_crawling')) !== 'false';
    const customDisallow = (await getSiteConfigValue('robots_custom_disallow')) || '';
    const customText = await getSiteConfigValue('robots_custom_text');

    // Default disallow paths
    const disallowPaths = ['/api/', '/admin/'];

    // Parse custom disallow paths (one per line or comma-separated)
    if (customDisallow) {
      const customPaths = customDisallow
        .split(/[\n,]/)
        .map((p) => p.trim())
        .filter((p) => p.length > 0);
      for (const path of customPaths) {
        if (!disallowPaths.includes(path)) {
          disallowPaths.push(path);
        }
      }
    }

    // If custom text is provided, it takes full precedence
    // But we still need to return a valid MetadataRoute.Robots
    // So we parse it as rules

    const rules: MetadataRoute.Robots['rules'] = [
      {
        userAgent: '*',
        allow: allowCrawling ? '/' : '',
        disallow: allowCrawling ? disallowPaths : '/',
      },
    ];

    return {
      rules,
      sitemap: `${siteUrl}/sitemap.xml`,
    };
  } catch (error) {
    console.error('Failed to generate dynamic robots.txt:', error);
    return {
      rules: [
        {
          userAgent: '*',
          allow: '/',
          disallow: ['/api/', '/admin/'],
        },
      ],
      sitemap: 'https://zhiling.tech/sitemap.xml',
    };
  }
}
