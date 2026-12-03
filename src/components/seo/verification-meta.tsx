'use client';

import { useEffect } from 'react';

export function VerificationMeta() {
  useEffect(() => {
    async function injectVerificationTags() {
      try {
        const res = await fetch('/api/seo/verification');
        if (!res.ok) return;
        const data = await res.json();

        const tags: { name: string; content: string }[] = [];

        // Google verification
        if (data.seo_google_verify) {
          tags.push({
            name: 'google-site-verification',
            content: data.seo_google_verify,
          });
        }

        // Bing verification
        if (data.seo_bing_verify) {
          tags.push({
            name: 'msvalidate.01',
            content: data.seo_bing_verify,
          });
        }

        // Baidu verification
        if (data.seo_baidu_verify) {
          tags.push({
            name: 'baidu-site-verification',
            content: data.seo_baidu_verify,
          });
        }

        // Remove any existing verification meta tags we might have added
        document
          .querySelectorAll('meta[data-seo-verify]')
          .forEach((el) => el.remove());

        // Add new verification meta tags
        tags.forEach((tag) => {
          const meta = document.createElement('meta');
          meta.setAttribute('name', tag.name);
          meta.setAttribute('content', tag.content);
          meta.setAttribute('data-seo-verify', 'true');
          document.head.appendChild(meta);
        });
      } catch {
        // Silently fail - verification tags are not critical
      }
    }

    injectVerificationTags();
  }, []);

  return null;
}
