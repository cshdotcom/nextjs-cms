import { db } from '@/lib/db';
import { NextResponse } from 'next/server';

const CACHE_HEADERS = {
  'Cache-Control': 'public, s-maxage=3600, max-age=3600',
};

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format'); // undefined | 'atom' | 'json'

    const configRes = await db.siteConfig.findMany();
    const config: Record<string, string> = {};
    for (const c of configRes) config[c.key] = c.value;

    const siteName = config.site_name || 'My CMS';
    const siteDescription = config.site_description || 'A modern CMS powered by Next.js';
    const siteUrl = config.site_url || 'https://example.com';
    const language = config.site_language || 'zh-CN';
    const adminEmail = config.admin_email || 'admin@example.com';

    const articles = await db.article.findMany({
      where: { published: true, deletedAt: null },
      orderBy: { publishedAt: 'desc' },
      take: 20,
      include: {
        author: { select: { name: true, username: true, email: true } },
        category: { select: { name: true, slug: true } },
        tags: { select: { name: true, slug: true } },
      },
    });

    // Build common article data
    const feedItems = articles.map(article => {
      const link = `${siteUrl}/blog/${article.slug}`;
      const pubDate = article.publishedAt
        ? new Date(article.publishedAt)
        : new Date(article.createdAt);
      const authorName = article.author?.name || article.author?.username || 'Unknown';
      const authorEmail = article.author?.email || adminEmail;

      const categories = [
        ...(article.category ? [article.category] : []),
        ...article.tags,
      ];

      return {
        title: article.title,
        link,
        guid: link,
        description: article.excerpt || article.content?.slice(0, 200) || '',
        content: article.content || '',
        categories,
        pubDate,
        authorName,
        authorEmail,
        coverImage: article.coverImage || null,
      };
    });

    // Route to appropriate format
    if (format === 'atom') {
      return generateAtom(siteName, siteDescription, siteUrl, language, feedItems);
    } else if (format === 'json') {
      return generateJsonFeed(siteName, siteDescription, siteUrl, language, feedItems);
    }

    // Default: RSS 2.0
    return generateRss2(siteName, siteDescription, siteUrl, language, adminEmail, feedItems);
  } catch (error) {
    console.error('Failed to generate RSS:', error);
    return NextResponse.json({ error: '生成RSS失败' }, { status: 500 });
  }
}

// ========== RSS 2.0 ==========
function generateRss2(
  siteName: string,
  siteDescription: string,
  siteUrl: string,
  language: string,
  adminEmail: string,
  items: ReturnType<typeof buildFeedItems>
) {
  const escapeXml = (str: string) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const itemsXml = items.map(item => {
    const categories = item.categories.map(cat =>
      `<category domain="${escapeXml(cat.slug ? `${siteUrl}/tag/${cat.slug}` : siteUrl)}">${escapeXml(cat.name)}</category>`
    ).join('\n        ');

    return `    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${item.link}</link>
      <guid isPermaLink="true">${item.link}</guid>
      <description>${escapeXml(item.description)}</description>
      <content:encoded><![CDATA[${item.content}]]></content:encoded>
      ${categories}
      <dc:creator>${escapeXml(item.authorName)}</dc:creator>
      <pubDate>${item.pubDate.toUTCString()}</pubDate>
      ${item.coverImage ? `<enclosure url="${escapeXml(item.coverImage)}" type="image/jpeg" length="0" />` : ''}
    </item>`;
  }).join('\n');

  const lastBuildDate = items.length > 0 ? items[0].pubDate.toUTCString() : new Date().toUTCString();

  const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"
  xmlns:dc="http://purl.org/dc/elements/1.1/"
  xmlns:content="http://purl.org/rss/1.0/modules/content/"
  xmlns:atom="http://www.w3.org/2005/Atom"
  xmlns:sy="http://purl.org/rss/1.0/modules/syndication/">
  <channel>
    <title>${escapeXml(siteName)}</title>
    <description>${escapeXml(siteDescription)}</description>
    <link>${siteUrl}</link>
    <language>${language}</language>
    <managingEditor>${escapeXml(adminEmail)} (${escapeXml(siteName)})</managingEditor>
    <webMaster>${escapeXml(adminEmail)} (${escapeXml(siteName)})</webMaster>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <generator>Next.js CMS</generator>
    <docs>https://www.rssboard.org/rss-specification</docs>
    <ttl>60</ttl>
    <sy:updatePeriod>hourly</sy:updatePeriod>
    <sy:updateFrequency>1</sy:updateFrequency>
    <atom:link href="${siteUrl}/api/rss" rel="self" type="application/rss+xml" />
    <atom:link href="${siteUrl}/api/rss?format=atom" rel="alternate" type="application/atom+xml" title="Atom 1.0" />
${itemsXml}
  </channel>
</rss>`;

  return new NextResponse(rss, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      ...CACHE_HEADERS,
    },
  });
}

// ========== Atom 1.0 ==========
function generateAtom(
  siteName: string,
  siteDescription: string,
  siteUrl: string,
  language: string,
  items: ReturnType<typeof buildFeedItems>
) {
  const escapeXml = (str: string) => str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

  const entries = items.map(item => {
    const categories = item.categories.map(cat =>
      `    <category term="${escapeXml(cat.name)}" />`
    ).join('\n');

    return `  <entry>
    <title>${escapeXml(item.title)}</title>
    <link href="${item.link}" rel="alternate" type="text/html" />
    <id>${item.link}</id>
    <updated>${item.pubDate.toISOString()}</updated>
    <published>${item.pubDate.toISOString()}</published>
    <author>
      <name>${escapeXml(item.authorName)}</name>
    </author>
    <summary type="html"><![CDATA[${item.description}]]></summary>
    <content type="html"><![CDATA[${item.content}]]></content>
${categories}
  </entry>`;
  }).join('\n');

  const updated = items.length > 0 ? items[0].pubDate.toISOString() : new Date().toISOString();

  const atom = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(siteName)}</title>
  <subtitle>${escapeXml(siteDescription)}</subtitle>
  <link href="${siteUrl}" rel="alternate" type="text/html" />
  <link href="${siteUrl}/api/rss?format=atom" rel="self" type="application/atom+xml" />
  <link href="${siteUrl}/api/rss" rel="alternate" type="application/rss+xml" title="RSS 2.0" />
  <id>${siteUrl}/</id>
  <updated>${updated}</updated>
  <generator uri="https://nextjs.org" version="16">Next.js CMS</generator>
  <lang>${language}</lang>
${entries}
</feed>`;

  return new NextResponse(atom, {
    headers: {
      'Content-Type': 'application/atom+xml; charset=utf-8',
      ...CACHE_HEADERS,
    },
  });
}

// ========== JSON Feed ==========
function generateJsonFeed(
  siteName: string,
  siteDescription: string,
  siteUrl: string,
  _language: string,
  items: ReturnType<typeof buildFeedItems>
) {
  const feed = {
    version: 'https://jsonfeed.org/version/1.1',
    title: siteName,
    description: siteDescription,
    home_page_url: siteUrl,
    feed_url: `${siteUrl}/api/rss?format=json`,
    language: _language,
    authors: [{
      name: siteName,
    }],
    items: items.map(item => ({
      id: item.link,
      url: item.link,
      title: item.title,
      content_html: item.content,
      summary: item.description,
      date_published: item.pubDate.toISOString(),
      authors: [{
        name: item.authorName,
      }],
      tags: item.categories.map(c => c.name),
      image: item.coverImage || undefined,
    })),
  };

  return NextResponse.json(feed, {
    headers: {
      'Content-Type': 'application/feed+json; charset=utf-8',
      ...CACHE_HEADERS,
    },
  });
}

// Helper type for feed items
type FeedItem = {
  title: string;
  link: string;
  guid: string;
  description: string;
  content: string;
  categories: Array<{ name: string; slug: string }>;
  pubDate: Date;
  authorName: string;
  authorEmail: string;
  coverImage: string | null;
};

function buildFeedItems(): FeedItem[] {
  return [];
}
