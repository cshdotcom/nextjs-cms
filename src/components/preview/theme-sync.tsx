'use client';

import { useEffect } from 'react';
import { useTheme } from 'next-themes';

/**
 * Reads the site config `theme_dark_mode` setting and applies it globally via next-themes.
 * This ensures the admin setting for dark mode takes effect on the frontend.
 */
export function ThemeSync({ config }: { config: Record<string, string> }) {
  const { setTheme } = useTheme();

  useEffect(() => {
    const darkModeSetting = config.theme_dark_mode;
    if (darkModeSetting && ['auto', 'light', 'dark'].includes(darkModeSetting)) {
      setTheme(darkModeSetting === 'auto' ? 'system' : darkModeSetting);
    }
  }, [config.theme_dark_mode, setTheme]);

  return null;
}
