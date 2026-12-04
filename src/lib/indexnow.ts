import { db } from '@/lib/db';

const INDEXNOW_ENDPOINTS = [
  'https://api.indexnow.org/indexnow',
  'https://www.bing.com/indexnow',
  'https://searchengines.yandex.ru/indexnow',
  'https://api.search.yahoo.com/indexnow',
];

/**
 * Fire-and-forget IndexNow + Bing submission for a freshly published URL.
 * Gated on the same site-config flags used by the update routes:
 *  - indexnow_api_key + indexnow_auto_submit === 'true'  → IndexNow
 *  - seo_bing_api_key                                      → Bing URL submit
 * The keyLocation is root-style ({siteUrl}/{key}.txt), served by middleware.
 * @param path Site-relative path (e.g. "/blog/my-post") — combined with the
 *             configured site_url, or an absolute URL used as-is.
 */
export async function submitToSearchEngines(path: string, sourceLabel: string): Promise<void> {
  try {
    const [keyConfig, autoSubmitConfig, siteUrlConfig, bingKeyConfig] = await Promise.all([
      db.siteConfig.findUnique({ where: { key: 'indexnow_api_key' } }),
      db.siteConfig.findUnique({ where: { key: 'indexnow_auto_submit' } }),
      db.siteConfig.findUnique({ where: { key: 'site_url' } }),
      db.siteConfig.findUnique({ where: { key: 'seo_bing_api_key' } }),
    ]);

    const siteUrl = siteUrlConfig?.value?.replace(/\/$/, '') || process.env.NEXTAUTH_URL?.replace(/\/$/, '') || 'https://zhiling.tech';
    const url = /^https?:\/\//.test(path) ? path : `${siteUrl}${path.startsWith('/') ? '' : '/'}${path}`;

    // IndexNow auto-submit
    if (keyConfig?.value && autoSubmitConfig?.value === 'true') {
      const host = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
      const payload = {
        host,
        key: keyConfig.value,
        keyLocation: `${siteUrl}/${keyConfig.value}.txt`,
        urlList: [url],
      };

      Promise.allSettled(
        INDEXNOW_ENDPOINTS.map((endpoint) =>
          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          }).catch(() => {})
        )
      ).then(() => {
        db.systemLog.create({
          data: {
            level: 'info',
            module: 'seo',
            action: 'indexnow_auto_submit',
            message: `IndexNow自动提交${sourceLabel}: ${url}`,
            metadata: JSON.stringify({ url }),
          },
        }).catch(() => {});
      });
    }

    // Bing auto-submit
    if (bingKeyConfig?.value) {
      const bingApiUrl = `https://ssl.bing.com/webmaster/api.svc/json/SubmitUrl?url=${encodeURIComponent(url)}&apikey=${encodeURIComponent(bingKeyConfig.value)}`;
      fetch(bingApiUrl, { method: 'GET' })
        .then(() => {
          db.systemLog.create({
            data: {
              level: 'info',
              module: 'seo',
              action: 'bing_auto_submit',
              message: `Bing自动提交${sourceLabel}: ${url}`,
              metadata: JSON.stringify({ url }),
            },
          }).catch(() => {});
        })
        .catch(() => {});
    }
  } catch {
    // Silently fail - auto-submit is not critical
  }
}
