import { db } from '@/lib/db';
import { SiteConfigLoader } from '@/components/preview/site-config-loader';
import { VisitTracker } from '@/components/visit-tracker';
import { LoadingProgressBar } from '@/components/preview/loading-progress-bar';
import { CookieConsent } from '@/components/preview/cookie-consent';
import { DemoModeBanner } from '@/components/demo-mode-banner';
import { AnnouncementBanner } from '@/components/admin/announcement-banner';

export default async function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Fetch site config for theme variables
  let themeVars = '';
  let customCss = '';
  // Shadcn variable overrides derived from the active theme (primary color etc.)
  let shadcnOverrides = '';

  try {
    const [activeTheme, configs] = await Promise.all([
      db.theme.findFirst({ where: { active: true } }),
      db.siteConfig.findMany({ orderBy: { key: 'asc' } }),
    ]);

    if (activeTheme?.config) {
      try {
        const config = JSON.parse(activeTheme.config);
        const vars: string[] = [];
        if (config.primaryColor) vars.push(`--primary-color: ${config.primaryColor}`);
        if (config.accentColor) vars.push(`--accent-color: ${config.accentColor}`);
        if (config.fontHeading) vars.push(`--font-heading: ${config.fontHeading}`);
        if (config.fontBody) vars.push(`--font-body: ${config.fontBody}`);
        if (config.contentWidth) vars.push(`--content-width: ${config.contentWidth}`);
        if (config.borderRadius !== undefined) vars.push(`--border-radius: ${config.borderRadius}px`);
        if (config.sidebarPosition) vars.push(`--sidebar-position: ${config.sidebarPosition}`);
        if (config.headerStyle) vars.push(`--header-style: ${config.headerStyle}`);
        themeVars = vars.join('; ');
        if (config.customCss) customCss = config.customCss;

        // Map the theme's colors onto the shadcn tokens the UI actually uses.
        // Injected at :root so Tailwind utilities (bg-primary, ring-ring, ...)
        // pick the theme color up live during preview and on the site.
        if (config.primaryColor) {
          shadcnOverrides += `--primary: ${config.primaryColor}; --sidebar-primary: ${config.primaryColor}; --ring: ${config.primaryColor};`;
        }
        if (config.accentColor) {
          shadcnOverrides += ` --chart-1: ${config.accentColor};`;
        }
        if (config.borderRadius !== undefined) {
          shadcnOverrides += ` --radius: ${config.borderRadius}px;`;
        }
      } catch {
        // Ignore parse errors
      }
    }

    // Also check for site-level custom CSS and theme config
    const configMap: Record<string, string> = {};
    for (const c of configs) {
      configMap[c.key] = c.value;
    }

    // Apply primary color from site config if set
    if (configMap.theme_primary_color) {
      const color = configMap.theme_primary_color;
      // Inject as CSS variable that can be used
      if (!themeVars) themeVars = '';
      themeVars += `; --site-primary: ${color}`;
      shadcnOverrides += ` --primary: ${color}; --sidebar-primary: ${color}; --ring: ${color};`;
    }

    // Apply custom CSS from site config
    if (configMap.theme_custom_css) {
      customCss = (customCss ? customCss + '\n' : '') + configMap.theme_custom_css;
    }
  } catch {
    // Database not available, use defaults
  }

  return (
    <>
      {themeVars && (
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { ${themeVars} }`,
          }}
        />
      )}
      {shadcnOverrides && (
        <style
          dangerouslySetInnerHTML={{
            __html: `:root { ${shadcnOverrides} }`,
          }}
        />
      )}
      {customCss && (
        <style
          dangerouslySetInnerHTML={{
            __html: customCss,
          }}
        />
      )}
      {/* Skip to content link for accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[200] focus:bg-emerald-600 focus:text-white focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-medium focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-emerald-400 focus:ring-offset-2"
      >
        跳转到主要内容
      </a>
      {/* Site-wide announcements (active ones from /api/announcements) */}
      <AnnouncementBanner />
      <SiteConfigLoader />
      <LoadingProgressBar />
      <DemoModeBanner />
      <VisitTracker />
      {/* site-theme-root: consumes --font-heading / --font-body / --content-width
          (rules in globals.css) so the active theme visibly changes the site */}
      <div id="main-content" className="site-theme-root">
        {children}
      </div>
      <CookieConsent />
    </>
  );
}
