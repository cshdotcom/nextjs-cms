'use client';

import { useEffect, useState } from 'react';
import { ThemeSync } from './theme-sync';

/**
 * Loads site config on the client side and passes it to ThemeSync
 * so that theme_dark_mode setting is applied via next-themes.
 */
export function SiteConfigLoader() {
  const [config, setConfig] = useState<Record<string, string>>({});

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const data = await res.json();
          setConfig(data);
        }
      } catch {
        // Keep defaults
      }
    }
    loadConfig();
  }, []);

  return <ThemeSync config={config} />;
}
