// Crawler / bot detection utilities

interface CrawlerInfo {
  isCrawler: boolean;
  crawlerName: string | null;
}

const CRAWLER_PATTERNS: Array<{ pattern: RegExp; name: string }> = [
  { pattern: /Googlebot/i, name: 'Googlebot' },
  { pattern: /Bingbot/i, name: 'Bingbot' },
  { pattern: /Baiduspider/i, name: 'Baiduspider' },
  { pattern: /YandexBot/i, name: 'YandexBot' },
  { pattern: /Sogou/i, name: 'Sogou' },
  { pattern: /360Spider/i, name: '360Spider' },
  { pattern: /DuckDuckBot/i, name: 'DuckDuckBot' },
  { pattern: /Slurp/i, name: 'Yahoo Slurp' },
  { pattern: /facebookexternalhit/i, name: 'Facebook' },
  { pattern: /Twitterbot/i, name: 'Twitter' },
  { pattern: /LinkedInBot/i, name: 'LinkedIn' },
  { pattern: /MJ12bot/i, name: 'Majestic' },
  { pattern: /AhrefsBot/i, name: 'Ahrefs' },
  { pattern: /SemrushBot/i, name: 'Semrush' },
  { pattern: /rogerbot/i, name: 'Moz' },
  { pattern: /bot/i, name: 'Unknown Bot' },
  { pattern: /crawl/i, name: 'Unknown Crawler' },
  { pattern: /spider/i, name: 'Unknown Spider' },
  { pattern: /fetch/i, name: 'Unknown Fetcher' },
];

export function detectCrawler(userAgent: string): CrawlerInfo {
  if (!userAgent) return { isCrawler: false, crawlerName: null };

  for (const { pattern, name } of CRAWLER_PATTERNS) {
    if (pattern.test(userAgent)) {
      return { isCrawler: true, crawlerName: name };
    }
  }

  return { isCrawler: false, crawlerName: null };
}
