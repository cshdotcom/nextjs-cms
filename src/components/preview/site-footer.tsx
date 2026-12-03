'use client';

import { useEffect, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail, Phone, MapPin, ExternalLink, Github, Twitter, Rss,
  ArrowUp, Heart, Send, MessageCircle, Check, Hash, FileText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SiteConfigData {
  site_name?: string;
  site_description?: string;
  site_logo_url?: string;
  contact_email?: string;
  contact_phone?: string;
  contact_address?: string;
  social_wechat?: string;
  social_weibo?: string;
  social_github?: string;
  social_twitter?: string;
  footer_custom_text?: string;
  footer_custom_html?: string;
  footer_icp?: string;
  footer_links?: string;
}

interface FriendLinkItem {
  id: string;
  name: string;
  url: string;
  logo?: string;
  description?: string;
  group?: string;
  visible: boolean;
  sortOrder?: number;
}

interface FooterLink {
  label: string;
  url: string;
}

interface TagData {
  id: string;
  name: string;
  slug: string;
  color?: string;
  _count?: { articles: number };
}

interface ArticleData {
  id: string;
  title: string;
  slug: string;
  publishedAt?: string;
  createdAt: string;
}

export function SiteFooter() {
  const [config, setConfig] = useState<SiteConfigData>({});
  const [friendLinks, setFriendLinks] = useState<FriendLinkItem[]>([]);
  const [footerLinks, setFooterLinks] = useState<FooterLink[]>([]);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [topTags, setTopTags] = useState<TagData[]>([]);
  const [latestArticles, setLatestArticles] = useState<ArticleData[]>([]);

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch('/api/site-config');
        if (res.ok) {
          const data = await res.json();
          setConfig(data);
          if (data.footer_links) {
            try {
              const links = JSON.parse(data.footer_links);
              if (Array.isArray(links)) {
                setFooterLinks(links);
              }
            } catch { /* keep empty */ }
          }
        }
      } catch { /* keep empty */ }
    }
    async function loadFriendLinks() {
      try {
        const res = await fetch('/api/friend-links');
        if (res.ok) {
          const data = await res.json();
          const visibleLinks = (Array.isArray(data) ? data : []).filter(
            (l: FriendLinkItem) => l.visible
          );
          setFriendLinks(visibleLinks);
        }
      } catch { /* keep empty */ }
    }
    async function loadTopTags() {
      try {
        const res = await fetch('/api/tags');
        if (res.ok) {
          const data = await res.json();
          const tags = Array.isArray(data) ? data : [];
          // Sort by article count and take top 5
          const sorted = tags
            .filter((t: TagData) => (t._count?.articles || 0) > 0)
            .sort((a: TagData, b: TagData) => (b._count?.articles || 0) - (a._count?.articles || 0))
            .slice(0, 5);
          setTopTags(sorted);
        }
      } catch { /* keep empty */ }
    }
    async function loadLatestArticles() {
      try {
        const res = await fetch('/api/articles?pageSize=3&status=published');
        if (res.ok) {
          const data = await res.json();
          setLatestArticles(data.data || []);
        }
      } catch { /* keep empty */ }
    }
    loadConfig();
    loadFriendLinks();
    loadTopTags();
    loadLatestArticles();
  }, []);

  // Back to top visibility
  useEffect(() => {
    const handleScroll = () => {
      setShowBackToTop(window.scrollY > 400);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes('@')) return;
    setSubscribing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 800));
      setSubscribed(true);
      setEmail('');
      setTimeout(() => setSubscribed(false), 3000);
    } catch {
      // Silently fail
    } finally {
      setSubscribing(false);
    }
  };

  const siteName = config.site_name || '智领科技';
  const siteDescription = config.site_description || '我们致力于为企业提供最前沿的数字化解决方案，通过创新技术和专业服务，助力企业实现数字化转型与业务增长。';
  const footerCustomText = config.footer_custom_text;
  const footerCustomHtml = config.footer_custom_html;
  const footerIcp = config.footer_icp;

  const hasEmail = !!config.contact_email;
  const hasPhone = !!config.contact_phone;
  const hasAddress = !!config.contact_address;
  const hasContact = hasEmail || hasPhone || hasAddress;
  const hasSocial = !!(config.social_wechat || config.social_weibo || config.social_github || config.social_twitter);
  const hasFooterLinks = footerLinks.length > 0;

  // Group friend links
  const friendLinkGroups = friendLinks.reduce((acc, link) => {
    const group = link.group || 'default';
    if (!acc[group]) acc[group] = [];
    acc[group].push(link);
    return acc;
  }, {} as Record<string, FriendLinkItem[]>);

  // Social icon hover animation classes
  const socialIconClasses = "w-9 h-9 rounded-lg bg-background border border-border/60 flex items-center justify-center text-muted-foreground transition-all duration-300 hover:scale-110 hover:-rotate-6 hover:text-foreground hover:border-emerald-500/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/20";

  // Footer link with underline slide animation
  const footerLinkClasses = "relative inline-block hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors after:content-[''] after:absolute after:bottom-[-2px] after:left-0 after:w-0 after:h-[1.5px] after:bg-emerald-500 dark:after:bg-emerald-400 after:transition-all after:duration-300 hover:after:w-full";

  return (
    <>
      <footer className="relative bg-muted/30">
        {/* Gradient top border - emerald to teal, 2px */}
        <div className="h-[2px] bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-600" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Main Footer Content */}
          <div className="py-8 md:py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8">
            {/* Brand */}
            <div className="sm:col-span-2">
              <div className="flex items-center gap-2 mb-4">
                {config.site_logo_url ? (
                  <img
                    src={config.site_logo_url}
                    alt={siteName}
                    className="w-8 h-8 rounded-lg object-contain"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">{siteName[0]}</span>
                  </div>
                )}
                <span className="font-bold text-xl">{siteName}</span>
              </div>
              <p className="text-muted-foreground max-w-sm leading-relaxed text-sm md:text-base">
                {siteDescription}
              </p>
              {/* Social media icons with hover animations */}
              {hasSocial && (
                <div className="mt-4 flex items-center gap-2">
                  {config.social_github && (
                    <a
                      href={config.social_github}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={socialIconClasses}
                      title="GitHub"
                    >
                      <Github className="h-4 w-4" />
                    </a>
                  )}
                  {config.social_twitter && (
                    <a
                      href={config.social_twitter}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={socialIconClasses}
                      title="Twitter/X"
                    >
                      <Twitter className="h-4 w-4" />
                    </a>
                  )}
                  {config.social_wechat && (
                    <span
                      className={socialIconClasses}
                      title={`微信: ${config.social_wechat}`}
                    >
                      <MessageCircle className="h-4 w-4" />
                    </span>
                  )}
                  {config.social_weibo && (
                    <a
                      href={`https://weibo.com/${config.social_weibo}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={socialIconClasses}
                      title="微博"
                    >
                      <span className="text-xs font-bold">微</span>
                    </a>
                  )}
                  <a
                    href="/api/rss"
                    className={socialIconClasses}
                    title="RSS 订阅"
                  >
                    <Rss className="h-4 w-4" />
                  </a>
                </div>
              )}
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">快速链接</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                <li><a href="/" className={footerLinkClasses}>首页</a></li>
                <li><a href="/blog" className={footerLinkClasses}>博客</a></li>
                <li><a href="/moments" className={footerLinkClasses}>瞬间</a></li>
                <li><a href="/archive" className={footerLinkClasses}>归档</a></li>
                <li><a href="/api-docs" className={footerLinkClasses}>API 文档</a></li>
                {hasFooterLinks && footerLinks.map((link, idx) => (
                  <li key={idx}>
                    <a
                      href={link.url}
                      target={link.url.startsWith('/') ? '_self' : '_blank'}
                      rel={link.url.startsWith('/') ? undefined : 'noopener noreferrer'}
                      className={`${footerLinkClasses} inline-flex items-center gap-1`}
                    >
                      {link.label}
                      {!link.url.startsWith('/') && <ExternalLink className="h-3 w-3" />}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            {/* 最近文章 */}
            <div>
              <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-emerald-500" />
                最近文章
              </h3>
              {latestArticles.length > 0 ? (
                <ul className="space-y-3">
                  {latestArticles.map(article => (
                    <li key={article.id}>
                      <a
                        href={`/blog/${article.slug}`}
                        className="group block"
                      >
                        <span className="text-sm text-muted-foreground group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors line-clamp-2 leading-snug relative inline-block after:content-[''] after:absolute after:bottom-[-1px] after:left-0 after:w-0 after:h-[1px] after:bg-emerald-500 after:transition-all after:duration-300 group-hover:after:w-full">
                          {article.title}
                        </span>
                        <span className="text-xs text-muted-foreground/60 mt-0.5 block">
                          {article.publishedAt
                            ? new Date(article.publishedAt).toLocaleDateString('zh-CN')
                            : new Date(article.createdAt).toLocaleDateString('zh-CN')}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-muted-foreground/50">暂无文章</p>
              )}
            </div>

            {/* Contact */}
            <div>
              <h3 className="font-semibold mb-4 text-sm uppercase tracking-wider text-muted-foreground">联系方式</h3>
              <ul className="space-y-2.5 text-sm text-muted-foreground">
                {hasEmail && (
                  <li>
                    <a
                      href={`mailto:${config.contact_email}`}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Mail className="h-3.5 w-3.5 shrink-0" />
                      {config.contact_email}
                    </a>
                  </li>
                )}
                {hasPhone && (
                  <li>
                    <a
                      href={`tel:${config.contact_phone}`}
                      className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0" />
                      {config.contact_phone}
                    </a>
                  </li>
                )}
                {hasAddress && (
                  <li className="leading-relaxed inline-flex items-start gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{config.contact_address}</span>
                  </li>
                )}
                {!hasContact && (
                  <>
                    <li>
                      <a href="mailto:contact@zhiling.tech" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 shrink-0" />
                        contact@zhiling.tech
                      </a>
                    </li>
                    <li>
                      <a href="tel:400-888-8888" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0" />
                        400-888-8888
                      </a>
                    </li>
                    <li className="leading-relaxed inline-flex items-start gap-1.5">
                      <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                      <span>北京市海淀区中关村科技园</span>
                    </li>
                  </>
                )}
              </ul>
            </div>
          </div>

          {/* 热门标签 Section */}
          {topTags.length > 0 && (
            <div className="py-6 border-t border-border/40">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <Hash className="h-3.5 w-3.5 text-emerald-500" />
                热门标签
              </h3>
              <div className="flex flex-wrap gap-2">
                {topTags.map(tag => (
                  <a
                    key={tag.id}
                    href={`/tag/${tag.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-all duration-200 px-3 py-1.5 rounded-full bg-muted/50 hover:bg-emerald-50 dark:hover:bg-emerald-950/20 border border-border/40 hover:border-emerald-500/30"
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: tag.color || '#10b981' }}
                    />
                    {tag.name}
                    <span className="text-[10px] text-muted-foreground/60">({tag._count?.articles || 0})</span>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Newsletter Subscription - Enhanced with prominent heading and subtle background */}
          <div className="py-6 border-t border-border/40">
            <div className="relative rounded-xl p-5 md:p-6 bg-gradient-to-r from-emerald-50/50 via-teal-50/30 to-emerald-50/50 dark:from-emerald-950/20 dark:via-teal-950/10 dark:to-emerald-950/20 border border-emerald-500/10">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2 text-foreground">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                      <Mail className="h-4 w-4 text-emerald-500" />
                    </div>
                    订阅更新
                  </h3>
                  <p className="text-sm text-muted-foreground mt-1">获取最新文章和动态，不错过任何精彩内容</p>
                </div>
                <form onSubmit={handleSubscribe} className="flex items-center gap-2 w-full md:w-auto">
                  <Input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="输入您的邮箱地址"
                    className="bg-background/80 border-border/60 md:w-64 h-9 text-sm"
                    required
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={subscribing || subscribed}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 h-9 gap-1.5"
                  >
                    {subscribed ? (
                      <><Check className="h-4 w-4" />已订阅</>
                    ) : (
                      <><Send className="h-4 w-4" />{subscribing ? '订阅中...' : '订阅'}</>
                    )}
                  </Button>
                </form>
              </div>
            </div>
          </div>

          {/* Friend Links */}
          {friendLinks.length > 0 && (
            <div className="py-6 border-t border-border/40">
              <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <ExternalLink className="h-3.5 w-3.5 text-emerald-500" />
                友情链接
              </h3>
              {Object.entries(friendLinkGroups).map(([group, links]) => (
                <div key={group} className="mb-3 last:mb-0">
                  {Object.keys(friendLinkGroups).length > 1 && group !== 'default' && (
                    <p className="text-xs text-muted-foreground mb-1.5">{group}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {links.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)).map(link => (
                      <a
                        key={link.id}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors px-3 py-1.5 rounded-md bg-muted/50 hover:bg-muted"
                      >
                        {link.logo && (
                          <img src={link.logo} alt="" className="w-4 h-4 rounded object-contain" />
                        )}
                        {link.name}
                        <ExternalLink className="h-3 w-3 opacity-50" />
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Custom Footer HTML */}
          {footerCustomHtml && (
            <div
              className="py-6 border-t border-border/40"
              dangerouslySetInnerHTML={{ __html: footerCustomHtml }}
            />
          )}

          {/* Wave SVG Divider */}
          <div className="border-t border-border/40 relative">
            <svg
              className="absolute -top-[14px] left-0 w-full h-[14px] text-muted/30"
              viewBox="0 0 1200 14"
              preserveAspectRatio="none"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M0 7 Q150 0 300 7 T600 7 T900 7 T1200 7 V14 H0 Z"
                fill="currentColor"
                className="text-muted/20"
              />
            </svg>
          </div>

          {/* Copyright Bar */}
          <div className="py-6">
            <div className="flex flex-col md:flex-row items-center justify-between gap-3 text-sm text-muted-foreground">
              <div className="flex items-center gap-1 flex-wrap justify-center">
                {footerCustomText ? (
                  <span>{footerCustomText}</span>
                ) : (
                  <span>&copy; {new Date().getFullYear()} {siteName}. 保留所有权利.</span>
                )}
                {footerIcp && (
                  <span className="ml-2">
                    <a
                      href="https://beian.miit.gov.cn/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-foreground transition-colors"
                    >
                      {footerIcp}
                    </a>
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1">
                  Powered by <Heart className="h-3 w-3 text-emerald-500 fill-emerald-500" /> ZCMS
                </span>
                <span className="text-border">|</span>
                <a href="/api/rss" className="hover:text-emerald-600 dark:hover:text-emerald-400 transition-colors flex items-center gap-1">
                  <Rss className="h-3 w-3" />RSS
                </a>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Back to Top Button - Enhanced with "TOP" text indicator */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, y: 16, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.8 }}
            transition={{ duration: 0.2 }}
            onClick={scrollToTop}
            className="fixed bottom-6 right-6 z-50 flex flex-col items-center gap-0.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/25 rounded-xl px-3 py-2 transition-colors"
            aria-label="回到顶部"
          >
            <ArrowUp className="h-4 w-4" />
            <span className="text-[9px] font-bold tracking-wider leading-none">TOP</span>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
