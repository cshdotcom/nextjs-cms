import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import bcrypt from 'bcryptjs';

export async function POST() {
  try {
    // Seeding creates a superadmin account and demo content - never allow
    // this to be triggered by unauthenticated requests.
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }
    const role = (session.user as { role?: string } | undefined)?.role;
    if (role !== 'superadmin') {
      return NextResponse.json({ error: '权限不足，仅超级管理员可执行初始化' }, { status: 403 });
    }

    // Seed default admin
    const adminExists = await db.admin.findFirst();
    let adminId = adminExists?.id;
    if (!adminExists) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      const admin = await db.admin.create({
        data: { username: 'admin', password: hashedPassword, name: '系统管理员', role: 'superadmin' },
      });
      adminId = admin.id;
    }

    // Seed site config
    const configExists = await db.siteConfig.findFirst({ where: { key: 'site_name' } });
    if (!configExists) {
      await db.siteConfig.createMany({
        data: [
          { key: 'site_name', value: '智领科技' },
          { key: 'site_description', value: '企业数字化解决方案' },
          { key: 'site_keywords', value: '企业数字化,网站建设,系统集成,数据分析' },
          { key: 'contact_email', value: 'contact@zhiling.tech' },
          { key: 'contact_phone', value: '400-888-8888' },
          { key: 'contact_address', value: '北京市海淀区中关村科技园' },
          { key: 'site_url', value: 'https://zhiling.tech' },
          // SEO verification codes
          { key: 'seo_google_verify', value: '' },
          { key: 'seo_bing_verify', value: '' },
          { key: 'seo_baidu_verify', value: '' },
          { key: 'seo_allow_crawling', value: 'true' },
          // Social media
          { key: 'social_twitter', value: '' },
          { key: 'social_github', value: '' },
          { key: 'social_weibo', value: '' },
          { key: 'social_wechat', value: '' },
          { key: 'social_linkedin', value: '' },
          // Open Graph defaults
          { key: 'og_default_image', value: '' },
          { key: 'og_default_type', value: 'website' },
          // Structured data
          { key: 'structured_data_enabled', value: 'true' },
          { key: 'structured_data_type', value: 'Organization' },
          { key: 'org_name', value: '智领科技' },
          { key: 'org_logo', value: '' },
          { key: 'org_url', value: 'https://zhiling.tech' },
        ],
      });
    } else {
      // Upsert SEO config entries that might not exist yet
      const seoConfigs = [
        { key: 'seo_google_verify', value: '' },
        { key: 'seo_bing_verify', value: '' },
        { key: 'seo_baidu_verify', value: '' },
        { key: 'seo_allow_crawling', value: 'true' },
        { key: 'social_twitter', value: '' },
        { key: 'social_github', value: '' },
        { key: 'social_weibo', value: '' },
        { key: 'social_wechat', value: '' },
        { key: 'social_linkedin', value: '' },
        { key: 'og_default_image', value: '' },
        { key: 'og_default_type', value: 'website' },
        { key: 'structured_data_enabled', value: 'true' },
        { key: 'structured_data_type', value: 'Organization' },
        { key: 'org_name', value: '智领科技' },
        { key: 'org_logo', value: '' },
        { key: 'org_url', value: 'https://zhiling.tech' },
      ];
      for (const config of seoConfigs) {
        const exists = await db.siteConfig.findFirst({ where: { key: config.key } });
        if (!exists) {
          await db.siteConfig.create({ data: config });
        }
      }
    }

    // Seed categories
    const catCount = await db.category.count();
    let techCatId: string | undefined;
    let prodCatId: string | undefined;
    if (catCount === 0) {
      const techCat = await db.category.create({ data: { name: '技术分享', slug: 'tech', description: '技术文章和教程' } });
      const prodCat = await db.category.create({ data: { name: '产品动态', slug: 'product', description: '产品更新和发布' } });
      await db.category.create({ data: { name: '行业洞察', slug: 'insights', description: '行业趋势和分析' } });
      techCatId = techCat.id;
      prodCatId = prodCat.id;
    } else {
      const firstCat = await db.category.findFirst({ where: { slug: 'tech' } });
      techCatId = firstCat?.id;
      const secondCat = await db.category.findFirst({ where: { slug: 'product' } });
      prodCatId = secondCat?.id;
    }

    // Seed tags
    const tagCount = await db.tag.count();
    if (tagCount === 0) {
      await db.tag.createMany({
        data: [
          { name: 'JavaScript', slug: 'javascript', color: '#f7df1e' },
          { name: 'React', slug: 'react', color: '#61dafb' },
          { name: 'Next.js', slug: 'nextjs', color: '#ffffff' },
          { name: 'TypeScript', slug: 'typescript', color: '#3178c6' },
          { name: 'AI', slug: 'ai', color: '#ff6b6b' },
          { name: '云计算', slug: 'cloud', color: '#10b981' },
        ],
      });
    }

    // Seed articles
    const articleCount = await db.article.count();
    if (articleCount === 0 && adminId) {
      const jsTag = await db.tag.findFirst({ where: { slug: 'javascript' } });
      const reactTag = await db.tag.findFirst({ where: { slug: 'react' } });
      const nextTag = await db.tag.findFirst({ where: { slug: 'nextjs' } });
      const aiTag = await db.tag.findFirst({ where: { slug: 'ai' } });
      const cloudTag = await db.tag.findFirst({ where: { slug: 'cloud' } });

      await db.article.create({
        data: {
          slug: 'nextjs-16-new-features',
          title: 'Next.js 16 新特性全解析',
          subtitle: '深入了解最新版本的革命性变化',
          content: '## Next.js 16 带来了什么\n\nNext.js 16 是一个重大版本更新，带来了许多令人兴奋的新特性...\n\n### 改进的性能\n\n新版本在构建速度和运行时性能方面都有显著提升...\n\n### 更好的开发体验\n\n新的开发工具和调试功能让开发更加高效...',
          excerpt: '全面解析 Next.js 16 的新特性，包括性能提升、开发体验改进等',
          published: true,
          featured: true,
          authorId: adminId,
          categoryId: techCatId,
          publishedAt: new Date(),
          tags: { connect: [{ id: nextTag?.id }, { id: reactTag?.id }].filter((t): t is { id: string } => !!t.id) },
        },
      });

      await db.article.create({
        data: {
          slug: 'ai-powered-cms-future',
          title: 'AI驱动的CMS：内容管理的未来',
          subtitle: '探索人工智能如何重塑内容管理系统',
          content: '## AI与CMS的结合\n\n随着AI技术的飞速发展，内容管理系统正在经历一场深刻的变革...\n\n### 智能内容生成\n\nAI可以根据主题和大纲自动生成高质量的文章内容...\n\n### 个性化推荐\n\n基于用户行为的智能推荐系统...',
          excerpt: '探索AI如何重塑内容管理系统的未来',
          published: true,
          authorId: adminId,
          categoryId: techCatId,
          publishedAt: new Date(),
          tags: { connect: [{ id: aiTag?.id }].filter((t): t is { id: string } => !!t.id) },
        },
      });

      await db.article.create({
        data: {
          slug: 'cloud-native-architecture',
          title: '云原生架构设计最佳实践',
          content: '## 云原生架构概述\n\n云原生架构是一种面向云计算环境设计的应用架构方法...',
          excerpt: '深入探讨云原生架构的设计原则和最佳实践',
          published: true,
          authorId: adminId,
          categoryId: techCatId,
          publishedAt: new Date(),
          tags: { connect: [{ id: cloudTag?.id }].filter((t): t is { id: string } => !!t.id) },
        },
      });

      await db.article.create({
        data: {
          slug: 'product-update-v2',
          title: '产品更新：V2.0版本发布',
          content: '## V2.0 重大更新\n\n我们很高兴地宣布 V2.0 版本正式发布...',
          published: true,
          authorId: adminId,
          categoryId: prodCatId,
          publishedAt: new Date(),
        },
      });

      await db.article.create({
        data: {
          slug: 'draft-article-example',
          title: '草稿文章示例',
          content: '这是一篇草稿文章，尚未发布...',
          published: false,
          authorId: adminId,
        },
      });
    }

    // Seed comments
    const commentCount = await db.comment.count();
    if (commentCount === 0) {
      const firstArticle = await db.article.findFirst({ where: { published: true } });
      if (firstArticle) {
        await db.comment.createMany({
          data: [
            { content: '非常棒的文章，学到了很多！', authorName: '张三', authorEmail: 'zhangsan@example.com', status: 'approved', articleId: firstArticle.id },
            { content: '请问有更详细的示例代码吗？', authorName: '李四', authorEmail: 'lisi@example.com', status: 'pending', articleId: firstArticle.id },
            { content: 'Great article, very helpful!', authorName: 'John', authorEmail: 'john@example.com', status: 'approved', articleId: firstArticle.id },
          ],
        });
      }
    }

    // Seed home page
    const existing = await db.page.findFirst({ where: { slug: 'home' } });
    if (existing) {
      const page = await db.page.findUnique({
        where: { id: existing.id },
        include: { blocks: { orderBy: { order: 'asc' } }, children: { orderBy: { sortOrder: 'asc' } } },
      });
      return NextResponse.json(page);
    }

    const page = await db.page.create({
      data: {
        slug: 'home',
        title: '智领科技 - 企业数字化解决方案',
        description: '智领科技为企业提供全方位数字化解决方案，包括网站建设、系统集成、数据分析和云端服务。',
        keywords: '企业数字化,网站建设,系统集成,数据分析',
        published: true,
        blocks: {
          create: [
            { type: 'hero', order: 0, content: JSON.stringify({ title: '打造卓越数字体验', subtitle: '我们为企业提供全方位的数字化解决方案，助力您的业务快速增长与创新突破', buttonText: '立即开始', buttonUrl: '#', secondaryButtonText: '了解更多', secondaryButtonUrl: '#features', backgroundStyle: 'gradient1', alignment: 'center' }) },
            { type: 'features', order: 1, content: JSON.stringify({ title: '核心优势', subtitle: '我们提供行业领先的技术解决方案', columns: 3, features: [
              { icon: 'Zap', title: '极速性能', description: '采用最新技术栈，确保您的网站加载速度达到毫秒级响应' },
              { icon: 'Shield', title: '安全可靠', description: '企业级安全防护体系，多层数据加密保障您的业务安全' },
              { icon: 'Palette', title: '精美设计', description: '专业设计团队打造，每一个像素都经过精心雕琢' },
              { icon: 'Search', title: 'SEO优化', description: '深度搜索引擎优化，让您的网站在搜索结果中脱颖而出' },
              { icon: 'Smartphone', title: '响应式布局', description: '完美适配所有设备，从手机到桌面都能获得最佳体验' },
              { icon: 'Headphones', title: '7×24支持', description: '全天候技术支持团队，随时为您解决任何问题' },
            ] }) },
            { type: 'stats', order: 2, content: JSON.stringify({ title: '数据见证实力', stats: [
              { value: '500', label: '服务企业', suffix: '+' },
              { value: '99.9', label: '系统可用率', suffix: '%' },
              { value: '50', label: '技术专家', suffix: '+' },
              { value: '10', label: '行业经验', suffix: '年' },
            ], backgroundStyle: 'dark' }) },
            { type: 'cta', order: 3, content: JSON.stringify({ title: '准备好开启数字化转型了吗？', subtitle: '立即联系我们，获取专属解决方案和免费咨询', buttonText: '免费咨询', buttonUrl: '#', backgroundStyle: 'gradient' }) },
            { type: 'testimonials', order: 4, content: JSON.stringify({ title: '客户评价', testimonials: [
              { name: '张明', role: 'CTO', company: '星辰科技', content: '合作两年来，技术团队的专业度和响应速度令人印象深刻，系统稳定性提升了300%。', rating: 5 },
              { name: '李雪', role: '产品总监', company: '云帆集团', content: '从设计到上线全程专业陪伴，产品用户体验大幅提升。', rating: 5 },
              { name: '王强', role: 'CEO', company: '博远创新', content: '数字化转型项目超出预期，ROI在半年内即达到200%！', rating: 5 },
            ] }) },
            { type: 'faq', order: 5, content: JSON.stringify({ title: '常见问题', subtitle: '关于我们服务的常见疑问解答', items: [
              { question: '项目开发周期通常是多长？', answer: '根据项目复杂度，标准网站通常2-4周，复杂系统4-8周。' },
              { question: '是否提供售后技术支持？', answer: '是的，我们提供7×24小时技术支持，紧急问题30分钟内响应。' },
              { question: '如何保证数据安全？', answer: '我们采用多层加密、定期备份、访问控制等企业级安全措施。' },
              { question: '可以定制开发吗？', answer: '当然可以！我们专注于定制化解决方案，全程为您量身打造。' },
            ] }) },
          ],
        },
      },
      include: { blocks: { orderBy: { order: 'asc' } }, children: { orderBy: { sortOrder: 'asc' } } },
    });

    return NextResponse.json(page, { status: 201 });
  } catch (error) {
    console.error('Failed to seed data:', error);
    return NextResponse.json({ error: 'Failed to seed data' }, { status: 500 });
  }
}
