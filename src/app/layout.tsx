import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/components/auth-provider";
import { ErrorBoundary } from "@/components/error-boundary";
import { db } from "@/lib/db";
import { getSiteUrl } from "@/lib/site-url";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

// Dynamically generate metadata including verification tags
export async function generateMetadata(): Promise<Metadata> {
  let googleVerify = "";
  let bingVerify = "";
  let baiduVerify = "";
  let siteName = "智领科技";
  let siteDescription = "智领科技为企业提供全方位数字化解决方案，包括网站建设、系统集成、数据分析和云端服务。500+企业信赖之选，99.9%系统可用率，10年行业深耕经验。";

  const siteUrl = await getSiteUrl();

  try {
    const configs = await db.siteConfig.findMany({
      where: {
        key: {
          in: [
            "seo_google_verify",
            "seo_bing_verify",
            "seo_baidu_verify",
            "site_name",
            "site_description",
          ],
        },
      },
    });
    const configMap = Object.fromEntries(configs.map((c) => [c.key, c.value]));

    googleVerify = configMap.seo_google_verify || "";
    bingVerify = configMap.seo_bing_verify || "";
    baiduVerify = configMap.seo_baidu_verify || "";
    siteName = configMap.site_name || siteName;
    siteDescription = configMap.site_description || siteDescription;
  } catch {
    // Use defaults if DB is not available
  }

  const other: Record<string, string> = {};
  if (googleVerify) other["google-site-verification"] = googleVerify;
  if (bingVerify) other["msvalidate.01"] = bingVerify;
  if (baiduVerify) other["baidu-site-verification"] = baiduVerify;

  return {
    title: `${siteName} - 企业数字化解决方案 | 网站建设·系统集成·数据分析`,
    description: siteDescription,
    keywords: "企业数字化,网站建设,系统集成,数据分析,云端服务,数字化转型,SEO优化,响应式设计,企业官网,定制开发",
    authors: [{ name: siteName }],
    creator: siteName,
    publisher: siteName,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    icons: { icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg" },
    openGraph: {
      title: `${siteName} - 企业数字化解决方案`,
      description: siteDescription,
      url: siteUrl,
      siteName: siteName,
      locale: "zh_CN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${siteName} - 企业数字化解决方案`,
      description: siteDescription,
    },
    alternates: {
      canonical: siteUrl,
      types: {
        "application/rss+xml": "/api/rss",
      },
    },
    other,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Read SEO verification codes from database for head injection
  let googleVerify = "";
  let bingVerify = "";
  let baiduVerify = "";
  let siteName = "智领科技";
  let siteDescription = "智领科技为企业提供全方位数字化解决方案，包括网站建设、系统集成、数据分析和云端服务。500+企业信赖之选，99.9%系统可用率，10年行业深耕经验。";

  const siteUrl = await getSiteUrl();

  try {
    const configs = await db.siteConfig.findMany({
      where: {
        key: {
          in: [
            "seo_google_verify",
            "seo_bing_verify",
            "seo_baidu_verify",
            "site_name",
            "site_description",
          ],
        },
      },
    });
    const configMap = Object.fromEntries(configs.map((c) => [c.key, c.value]));

    googleVerify = configMap.seo_google_verify || "";
    bingVerify = configMap.seo_bing_verify || "";
    baiduVerify = configMap.seo_baidu_verify || "";
    siteName = configMap.site_name || siteName;
    siteDescription = configMap.site_description || siteDescription;
  } catch {
    // Use defaults if DB is not available
  }

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        {/* Search Engine Verification Meta Tags */}
        {googleVerify && (
          <meta name="google-site-verification" content={googleVerify} />
        )}
        {bingVerify && (
          <meta name="msvalidate.01" content={bingVerify} />
        )}
        {baiduVerify && (
          <meta name="baidu-site-verification" content={baiduVerify} />
        )}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Organization",
              name: siteName,
              url: siteUrl,
              logo: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
              description: "企业数字化解决方案提供商",
              contactPoint: {
                "@type": "ContactPoint",
                telephone: "+86-400-888-8888",
                contactType: "customer service",
                availableLanguage: "Chinese",
              },
              sameAs: [],
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: siteName,
              url: siteUrl,
              potentialAction: {
                "@type": "SearchAction",
                target: `${siteUrl}/search?q={search_term_string}`,
                "query-input": "required name=search_term_string",
              },
            }),
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "WebPage",
              name: `${siteName} - 企业数字化解决方案`,
              description: siteDescription,
              url: siteUrl,
            }),
          }}
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AuthProvider>
            <ErrorBoundary>
              {children}
            </ErrorBoundary>
            <Toaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
