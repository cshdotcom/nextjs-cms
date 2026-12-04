export interface PageData {
  id: string;
  slug: string;
  title: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  published: boolean;
  noIndex?: boolean;
  noFollow?: boolean;
  parentId?: string | null;
  sortOrder: number;
  template?: string;
  metaTitle?: string;
  metaDescription?: string;
  scheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  blocks: BlockData[];
  children?: PageData[];
  parent?: { id: string; title: string; slug: string } | null;
}

export interface BlockData {
  id: string;
  pageId: string;
  type: BlockType;
  content: string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

export type BlockType =
  | 'hero'
  | 'features'
  | 'stats'
  | 'cta'
  | 'gallery'
  | 'testimonials'
  | 'faq'
  | 'markdown'
  | 'html'
  | 'spacer'
  | 'divider'
  | 'pricing'
  | 'timeline'
  | 'team'
  | 'contact_form'
  | 'map_embed'
  | 'counter'
  | 'cta_video'
  | 'newsletter'
  | 'tabs'
  | 'accordion'
  | 'progress'
  | 'alert'
  | 'audio'
  | 'toc'
  | 'code_preview'
  | 'embed'
  | 'rating'
  | 'steps'
  | 'table'
  | 'video'
  | 'quote'
  | 'columns'
  | 'button'
  | 'heading'
  | 'list'
  | 'code'
  | 'math'
  | 'card'
  | 'charts';

export interface HeroContent {
  title: string;
  subtitle: string;
  buttonText: string;
  buttonUrl: string;
  secondaryButtonText?: string;
  secondaryButtonUrl?: string;
  backgroundStyle: 'gradient1' | 'gradient2' | 'gradient3' | 'gradient4';
  alignment: 'left' | 'center';
}

export interface FeatureItem {
  icon: string;
  title: string;
  description: string;
}

export interface FeaturesContent {
  title: string;
  subtitle?: string;
  columns: 2 | 3 | 4;
  features: FeatureItem[];
}

export interface StatItem {
  value: string;
  label: string;
  suffix?: string;
}

export interface StatsContent {
  title?: string;
  stats: StatItem[];
  backgroundStyle: 'default' | 'dark' | 'gradient';
}

export interface CTAContent {
  title: string;
  subtitle?: string;
  buttonText: string;
  buttonUrl: string;
  backgroundStyle: 'gradient' | 'dark' | 'light';
}

export interface GalleryItem {
  url: string;
  alt: string;
  caption?: string;
  title?: string;
  blurDataURL?: string;
}

export interface GalleryContent {
  title?: string;
  columns: 2 | 3 | 4 | 5;
  items: GalleryItem[];
  layout?: 'grid' | 'masonry' | 'carousel';
  aspectRatio?: 'original' | 'square' | '16:9' | '4:3';
  gap?: 'sm' | 'md' | 'lg';
  hoverEffect?: 'zoom' | 'overlay' | 'grayscale' | 'none';
  enableLightbox?: boolean;
}

export interface TestimonialItem {
  name: string;
  role: string;
  company?: string;
  content: string;
  avatar?: string;
  rating?: number;
}

export interface TestimonialsContent {
  title: string;
  testimonials: TestimonialItem[];
}

export interface FAQItem {
  question: string;
  answer: string;
  category?: string;
}

export interface FAQContent {
  title: string;
  subtitle?: string;
  items: FAQItem[];
}

export interface MarkdownContent {
  content: string;
}

export interface HTMLContent {
  content: string;
}

export interface SpacerContent {
  height: number;
}

export interface DividerContent {
  style: 'solid' | 'dashed' | 'dotted' | 'gradient';
  width: 'full' | 'centered';
}

// ── New Block Types ─────────────────────────────────────────

export interface PricingItem {
  name: string;
  price: string;
  period?: string;
  description?: string;
  features: string[];
  buttonText: string;
  buttonUrl: string;
  highlighted?: boolean;
}

export interface PricingContent {
  title: string;
  subtitle?: string;
  columns: 2 | 3 | 4;
  plans: PricingItem[];
}

export interface TimelineItem {
  title: string;
  date: string;
  description: string;
  icon?: string;
}

export interface TimelineContent {
  title: string;
  subtitle?: string;
  items: TimelineItem[];
  style: 'vertical' | 'horizontal';
}

export interface TeamMember {
  name: string;
  role: string;
  avatar?: string;
  bio?: string;
  socialLinks?: { platform: string; url: string }[];
}

export interface TeamContent {
  title: string;
  subtitle?: string;
  columns: 2 | 3 | 4;
  members: TeamMember[];
}

export interface ContactFormContent {
  title: string;
  subtitle?: string;
  fields: { name: string; type: 'text' | 'email' | 'phone' | 'textarea'; label: string; required: boolean; placeholder?: string }[];
  submitText: string;
  recipientEmail?: string;
  successMessage?: string;
  backgroundImage?: string;
}

export interface MapEmbedContent {
  title?: string;
  embedUrl: string;
  width?: string;
  height?: string;
  address?: string;
}

export interface CounterItem {
  value: number;
  label: string;
  suffix?: string;
  prefix?: string;
  duration?: number;
}

export interface CounterContent {
  title?: string;
  subtitle?: string;
  backgroundStyle: 'default' | 'dark' | 'gradient';
  items: CounterItem[];
}

export interface CTAVideoContent {
  title: string;
  subtitle?: string;
  videoUrl: string;
  videoType: 'youtube' | 'bilibili' | 'native';
  buttonText?: string;
  buttonUrl?: string;
  backgroundStyle: 'gradient' | 'dark' | 'light';
}

export interface NewsletterContent {
  title: string;
  subtitle?: string;
  placeholder?: string;
  buttonText: string;
  description?: string;
  backgroundStyle: 'gradient' | 'dark' | 'light';
}

// ── Issue 14: New Block Types ─────────────────────────────────

export interface TabItem {
  title: string;
  content: string;
}

export interface TabsContent {
  title?: string;
  tabs: TabItem[];
  style: 'underline' | 'pills' | 'bordered';
}

export interface AccordionItem {
  title: string;
  content: string;
  open?: boolean;
}

export interface AccordionContent {
  title?: string;
  items: AccordionItem[];
  allowMultiple?: boolean;
}

export interface ProgressItem {
  label: string;
  value: number;
  max?: number;
  color?: string;
  showValue?: boolean;
}

export interface ProgressContent {
  title?: string;
  items: ProgressItem[];
  style: 'bar' | 'circle';
}

export interface AlertContent {
  type: 'info' | 'warning' | 'error' | 'success';
  title?: string;
  content: string;
  dismissible?: boolean;
}

export interface AudioContent {
  title?: string;
  src: string;
  autoplay?: boolean;
  loop?: boolean;
}

export interface TocContent {
  title?: string;
  source: 'auto' | 'custom';
  headings?: { text: string; level: number }[];
}

export interface CodePreviewContent {
  title?: string;
  htmlCode: string;
  cssCode?: string;
  jsCode?: string;
}

export interface EmbedContent {
  title?: string;
  url: string;
  type: 'youtube' | 'twitter' | 'bilibili' | 'codepen' | 'generic';
  width?: string;
  height?: string;
}

export interface RatingContent {
  title?: string;
  items: { label: string; value: number; max?: number }[];
  style: 'star' | 'number';
}

export interface StepItem {
  title: string;
  content: string;
}

export interface StepsContent {
  title?: string;
  items: StepItem[];
  style: 'numbered' | 'timeline' | 'card';
}

// ── Content Blocks (table / video / quote / columns / button / heading / list / code / math / card / charts) ──

export interface TableCell {
  /** Unique cell id used to track merges */
  id: string;
  text: string;
  colSpan: number;
  rowSpan: number;
  /** True for header (th) cells */
  header?: boolean;
}

export interface TableContent {
  rows: TableCell[][];
  /** Table caption rendered above the table */
  caption?: string;
  striped?: boolean;
  bordered?: boolean;
  firstRowHeader?: boolean;
}

export interface VideoContent {
  title?: string;
  url: string;
  /** youtube | bilibili | direct mp4/webm */
  type: 'youtube' | 'bilibili' | 'native';
  /** Poster/cover image URL */
  cover?: string;
  autoplay?: boolean;
  height?: string;
}

export interface QuoteContent {
  text: string;
  author?: string;
  source?: string;
  sourceUrl?: string;
  align?: 'left' | 'center';
}

export interface ColumnsContent {
  columns: { id: string; content: string }[];
  gap?: 'sm' | 'md' | 'lg';
  stackedOnMobile?: boolean;
}

export interface ButtonContent {
  text: string;
  url: string;
  style: 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
  size: 'sm' | 'md' | 'lg';
  align: 'left' | 'center' | 'right';
  openInNewTab?: boolean;
  fullWidth?: boolean;
}

export interface HeadingContent {
  text: string;
  level: 1 | 2 | 3 | 4;
  align?: 'left' | 'center' | 'right';
  id?: string;
}

export interface ListContent {
  items: string[];
  ordered: boolean;
  start?: number;
}

export interface CodeContent {
  code: string;
  language: string;
  title?: string;
  showLineNumbers?: boolean;
}

export interface MathContent {
  latex: string;
  /** Inline vs display mode */
  display?: boolean;
  caption?: string;
}

export interface CardContent {
  title: string;
  text: string;
  image?: string;
  link?: string;
  linkText?: string;
  imagePosition?: 'top' | 'bottom' | 'left' | 'right' | 'none';
}

export interface ChartItem {
  label: string;
  value: number;
  color?: string;
}

export interface ChartsContent {
  title?: string;
  chartType: 'bar' | 'line' | 'pie';
  data: ChartItem[];
  showLegend?: boolean;
  showValues?: boolean;
}


// ── Block Content Map ──────────────────────────────────────

export type BlockContentMap = {
  hero: HeroContent;
  features: FeaturesContent;
  stats: StatsContent;
  cta: CTAContent;
  gallery: GalleryContent;
  testimonials: TestimonialsContent;
  faq: FAQContent;
  markdown: MarkdownContent;
  html: HTMLContent;
  spacer: SpacerContent;
  divider: DividerContent;
  pricing: PricingContent;
  timeline: TimelineContent;
  team: TeamContent;
  contact_form: ContactFormContent;
  map_embed: MapEmbedContent;
  counter: CounterContent;
  cta_video: CTAVideoContent;
  newsletter: NewsletterContent;
  tabs: TabsContent;
  accordion: AccordionContent;
  progress: ProgressContent;
  alert: AlertContent;
  audio: AudioContent;
  toc: TocContent;
  code_preview: CodePreviewContent;
  embed: EmbedContent;
  rating: RatingContent;
  steps: StepsContent;
  table: TableContent;
  video: VideoContent;
  quote: QuoteContent;
  columns: ColumnsContent;
  button: ButtonContent;
  heading: HeadingContent;
  list: ListContent;
  code: CodeContent;
  math: MathContent;
  card: CardContent;
  charts: ChartsContent;
};

export const BLOCK_DEFAULTS: Record<BlockType, string> = {
  hero: JSON.stringify({
    title: '打造卓越数字体验',
    subtitle: '我们为企业提供全方位的数字化解决方案，助力您的业务快速增长与创新突破',
    buttonText: '立即开始',
    buttonUrl: '#',
    secondaryButtonText: '了解更多',
    secondaryButtonUrl: '#features',
    backgroundStyle: 'gradient1',
    alignment: 'center',
  } as HeroContent),
  features: JSON.stringify({
    title: '核心优势',
    subtitle: '我们提供行业领先的技术解决方案',
    columns: 3,
    features: [
      { icon: 'Zap', title: '极速性能', description: '采用最新技术栈，确保您的网站加载速度达到毫秒级响应' },
      { icon: 'Shield', title: '安全可靠', description: '企业级安全防护体系，多层数据加密保障您的业务安全' },
      { icon: 'Palette', title: '精美设计', description: '专业设计团队打造，每一个像素都经过精心雕琢' },
      { icon: 'Search', title: 'SEO优化', description: '深度搜索引擎优化，让您的网站在搜索结果中脱颖而出' },
      { icon: 'Smartphone', title: '响应式布局', description: '完美适配所有设备，从手机到桌面都能获得最佳体验' },
      { icon: 'Headphones', title: '7×24支持', description: '全天候技术支持团队，随时为您解决任何问题' },
    ],
  } as FeaturesContent),
  stats: JSON.stringify({
    title: '数据见证实力',
    stats: [
      { value: '500', label: '服务企业', suffix: '+' },
      { value: '99.9', label: '系统可用率', suffix: '%' },
      { value: '50', label: '技术专家', suffix: '+' },
      { value: '10', label: '行业经验', suffix: '年' },
    ],
    backgroundStyle: 'dark',
  } as StatsContent),
  cta: JSON.stringify({
    title: '准备好开启数字化转型了吗？',
    subtitle: '立即联系我们，获取专属解决方案和免费咨询',
    buttonText: '免费咨询',
    buttonUrl: '#',
    backgroundStyle: 'gradient',
  } as CTAContent),
  gallery: JSON.stringify({
    title: '项目展示',
    columns: 3,
    items: [
      { url: 'https://picsum.photos/seed/proj1/600/400', alt: '项目一', caption: '企业官网重构' },
      { url: 'https://picsum.photos/seed/proj2/600/400', alt: '项目二', caption: '电商平台开发' },
      { url: 'https://picsum.photos/seed/proj3/600/400', alt: '项目三', caption: '数据可视化系统' },
    ],
  } as GalleryContent),
  testimonials: JSON.stringify({
    title: '客户评价',
    testimonials: [
      { name: '张明', role: 'CTO', company: '星辰科技', content: '合作两年来，技术团队的专业度和响应速度令人印象深刻，系统稳定性提升了300%。', rating: 5 },
      { name: '李雪', role: '产品总监', company: '云帆集团', content: '从设计到上线全程专业陪伴，产品用户体验大幅提升，客户满意度显著增长。', rating: 5 },
      { name: '王强', role: 'CEO', company: '博远创新', content: '数字化转型项目超出预期，ROI在半年内即达到200%，强烈推荐！', rating: 5 },
    ],
  } as TestimonialsContent),
  faq: JSON.stringify({
    title: '常见问题',
    subtitle: '关于我们服务的常见疑问解答',
    items: [
      { question: '项目开发周期通常是多长？', answer: '根据项目复杂度，标准网站通常2-4周，复杂系统4-8周。我们会在项目启动前提供详细的时间规划。' },
      { question: '是否提供售后技术支持？', answer: '是的，我们提供7×24小时技术支持，包含在服务套餐内。紧急问题30分钟内响应，常规问题2小时内处理。' },
      { question: '如何保证数据安全？', answer: '我们采用多层加密、定期备份、访问控制等企业级安全措施，并通过ISO 27001信息安全认证。' },
      { question: '可以定制开发吗？', answer: '当然可以！我们专注于定制化解决方案，从需求分析到上线部署，全程为您量身打造。' },
    ],
  } as FAQContent),
  markdown: JSON.stringify({
    content: '## 欢迎使用\n\n这是一个 **Markdown** 区块，您可以使用 Markdown 语法来编写内容。\n\n- 支持列表\n- 支持链接\n- 支持**加粗**和*斜体*\n\n> 引用文本也可以使用\n\n```javascript\nconsole.log("Hello World!");\n```',
  } as MarkdownContent),
  html: JSON.stringify({
    content: '<div style="padding:2rem;text-align:center;border-radius:12px;background:linear-gradient(135deg,#f0fdf4,#ecfdf5);"><h3 style="font-size:1.5rem;font-weight:700;margin-bottom:0.5rem;">自定义 HTML 区块</h3><p style="color:#666;">您可以在这里编写任意 HTML 代码来实现更丰富的内容展示</p></div>',
  } as HTMLContent),
  spacer: JSON.stringify({
    height: 60,
  } as SpacerContent),
  divider: JSON.stringify({
    style: 'gradient',
    width: 'centered',
  } as DividerContent),
  pricing: JSON.stringify({
    title: '价格方案',
    subtitle: '选择最适合您的方案',
    columns: 3,
    plans: [
      {
        name: '基础版',
        price: '¥99',
        period: '/月',
        description: '适合个人用户和小型项目',
        features: ['5个页面', '1GB存储空间', '基础SEO', '邮件支持'],
        buttonText: '开始使用',
        buttonUrl: '#',
        highlighted: false,
      },
      {
        name: '专业版',
        price: '¥299',
        period: '/月',
        description: '适合中小企业和团队',
        features: ['无限页面', '10GB存储空间', '高级SEO', '优先支持', '自定义域名', '多语言支持'],
        buttonText: '立即升级',
        buttonUrl: '#',
        highlighted: true,
      },
      {
        name: '企业版',
        price: '¥999',
        period: '/月',
        description: '适合大型企业和定制需求',
        features: ['无限页面', '100GB存储空间', '全套SEO工具', '7×24专线支持', '私有部署', 'API接口', 'SLA保障'],
        buttonText: '联系我们',
        buttonUrl: '#',
        highlighted: false,
      },
    ],
  } as PricingContent),
  timeline: JSON.stringify({
    title: '发展历程',
    subtitle: '我们的成长之路',
    items: [
      { title: '公司成立', date: '2018年1月', description: '在科技创新的浪潮中，我们正式启航，专注于数字化解决方案' },
      { title: '获得A轮融资', date: '2019年6月', description: '成功获得知名投资机构A轮融资，加速产品研发和市场拓展' },
      { title: '用户突破10万', date: '2020年12月', description: '服务用户数量突破10万大关，产品获得市场广泛认可' },
      { title: '全球化布局', date: '2022年3月', description: '开启国际化战略，服务覆盖东南亚、欧洲等海外市场' },
    ],
    style: 'vertical',
  } as TimelineContent),
  team: JSON.stringify({
    title: '核心团队',
    subtitle: '遇见我们优秀的团队成员',
    columns: 3,
    members: [
      { name: '陈志远', role: 'CEO & 创始人', avatar: '', bio: '连续创业者，曾任某知名科技公司VP，15年互联网经验', socialLinks: [{ platform: 'github', url: '#' }] },
      { name: '林雅婷', role: '设计总监', avatar: '', bio: '前阿里巴巴高级设计师，精通品牌设计与用户体验', socialLinks: [{ platform: 'dribbble', url: '#' }] },
      { name: '张浩然', role: '技术负责人', avatar: '', bio: '全栈工程师，开源项目贡献者，10年+开发经验', socialLinks: [{ platform: 'github', url: '#' }] },
    ],
  } as TeamContent),
  contact_form: JSON.stringify({
    title: '联系我们',
    subtitle: '有任何问题或建议？欢迎随时与我们联系',
    fields: [
      { name: 'name', type: 'text', label: '姓名', required: true, placeholder: '请输入您的姓名' },
      { name: 'email', type: 'email', label: '邮箱', required: true, placeholder: '请输入您的邮箱' },
      { name: 'phone', type: 'phone', label: '电话', required: false, placeholder: '请输入您的电话号码' },
      { name: 'message', type: 'textarea', label: '留言', required: true, placeholder: '请输入您的留言内容' },
    ],
    submitText: '发送消息',
    recipientEmail: '',
    successMessage: '感谢您的留言，我们会尽快回复！',
  } as ContactFormContent),
  map_embed: JSON.stringify({
    title: '公司地址',
    embedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3412.7496!2d121.4737!3d31.2304!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMzHCsDEzJzQ5LjQiTiAxMjHCsDI4JzI1LjMiRQ!5e0!3m2!1szh-CN!2scn!4v1',
    height: '400',
    address: '上海市浦东新区陆家嘴金融中心',
  } as MapEmbedContent),
  counter: JSON.stringify({
    title: '数字说明一切',
    subtitle: '用数据展示我们的成就',
    backgroundStyle: 'gradient',
    items: [
      { value: 1520, label: '满意客户', suffix: '+', duration: 2000 },
      { value: 3200, label: '完成项目', suffix: '+', duration: 2500 },
      { value: 98, label: '客户好评率', suffix: '%', duration: 2000 },
      { value: 15, label: '行业奖项', prefix: '', duration: 1500 },
    ],
  } as CounterContent),
  cta_video: JSON.stringify({
    title: '了解我们的故事',
    subtitle: '观看视频，深入了解我们的团队、产品与愿景',
    videoUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    videoType: 'youtube',
    buttonText: '了解更多',
    buttonUrl: '#',
    backgroundStyle: 'dark',
  } as CTAVideoContent),
  newsletter: JSON.stringify({
    title: '订阅我们的资讯',
    subtitle: '获取最新行业动态、产品更新和独家内容',
    placeholder: '输入您的邮箱地址',
    buttonText: '立即订阅',
    description: '我们尊重您的隐私，您可以随时取消订阅',
    backgroundStyle: 'gradient',
  } as NewsletterContent),
  tabs: JSON.stringify({
    title: '选项卡',
    tabs: [
      { title: '概览', content: '这是概览选项卡的内容，展示项目的基本信息和介绍。' },
      { title: '详情', content: '这是详情选项卡，包含更详细的技术说明和使用指南。' },
      { title: '更新日志', content: '这是更新日志选项卡，记录了版本更新和功能改进。' },
    ],
    style: 'underline',
  } as TabsContent),
  accordion: JSON.stringify({
    title: '常见问题',
    items: [
      { title: '如何开始使用？', content: '注册账号后，您可以立即开始创建内容。系统提供了直观的编辑器和丰富的模板。', open: true },
      { title: '支持哪些功能？', content: '支持文章管理、页面构建、媒体库、评论系统、SEO优化、主题定制等核心功能。' },
      { title: '如何获取技术支持？', content: '您可以通过在线工单、邮件或社区论坛获取技术支持，我们将在24小时内响应。' },
    ],
    allowMultiple: false,
  } as AccordionContent),
  progress: JSON.stringify({
    title: '项目进度',
    items: [
      { label: '前端开发', value: 85, color: '#10b981', showValue: true },
      { label: '后端开发', value: 72, color: '#14b8a6', showValue: true },
      { label: '测试覆盖', value: 60, color: '#f59e0b', showValue: true },
    ],
    style: 'bar',
  } as ProgressContent),
  alert: JSON.stringify({
    type: 'info',
    title: '提示',
    content: '这是一条信息提示，用于向用户展示重要信息或操作指引。',
    dismissible: true,
  } as AlertContent),
  audio: JSON.stringify({
    title: '播客音频',
    src: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3',
    autoplay: false,
    loop: false,
  } as AudioContent),
  toc: JSON.stringify({
    title: '目录',
    source: 'custom',
    headings: [
      { text: '入门指南', level: 2 },
      { text: '安装配置', level: 3 },
      { text: '基本用法', level: 3 },
      { text: '高级功能', level: 2 },
      { text: 'API参考', level: 3 },
    ],
  } as TocContent),
  code_preview: JSON.stringify({
    title: '代码预览',
    htmlCode: '<div class="demo">\n  <h2>Hello World</h2>\n  <p>This is a live preview</p>\n</div>',
    cssCode: '.demo {\n  padding: 2rem;\n  border-radius: 8px;\n  background: linear-gradient(135deg, #f0fdf4, #ecfdf5);\n  text-align: center;\n}\n.demo h2 { color: #10b981; }',
  } as CodePreviewContent),
  embed: JSON.stringify({
    title: '嵌入内容',
    url: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
    type: 'youtube',
    width: '100%',
    height: '400',
  } as EmbedContent),
  rating: JSON.stringify({
    title: '用户评价',
    items: [
      { label: '易用性', value: 4.5, max: 5 },
      { label: '性能', value: 4.0, max: 5 },
      { label: '设计', value: 5.0, max: 5 },
    ],
    style: 'star',
  } as RatingContent),
  steps: JSON.stringify({
    title: '使用步骤',
    items: [
      { title: '注册账号', content: '填写基本信息完成注册，获取专属管理后台。' },
      { title: '配置站点', content: '设置站点名称、主题样式和基础配置。' },
      { title: '创建内容', content: '使用可视化编辑器创建您的第一篇文章或页面。' },
      { title: '发布上线', content: '预览确认无误后，一键发布到线上。' },
    ],
    style: 'numbered',
  } as StepsContent),
  table: JSON.stringify({
    caption: '',
    striped: true,
    bordered: true,
    firstRowHeader: true,
    rows: [
      [
        { id: 'r1c1', text: '产品', colSpan: 1, rowSpan: 1, header: true },
        { id: 'r1c2', text: '价格', colSpan: 1, rowSpan: 1, header: true },
        { id: 'r1c3', text: '评分', colSpan: 1, rowSpan: 1, header: true },
      ],
      [
        { id: 'r2c1', text: '标准版', colSpan: 1, rowSpan: 1 },
        { id: 'r2c2', text: '¥99/月', colSpan: 1, rowSpan: 1 },
        { id: 'r2c3', text: '4.5', colSpan: 1, rowSpan: 1 },
      ],
      [
        { id: 'r3c1', text: '专业版', colSpan: 1, rowSpan: 1 },
        { id: 'r3c2', text: '¥299/月', colSpan: 1, rowSpan: 1 },
        { id: 'r3c3', text: '5.0', colSpan: 1, rowSpan: 1 },
      ],
    ],
  } as TableContent),
  video: JSON.stringify({
    title: '视频',
    url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    type: 'youtube',
    cover: '',
    autoplay: false,
    height: '450',
  } as VideoContent),
  quote: JSON.stringify({
    text: 'stay hungry, stay foolish.',
    author: 'Steve Jobs',
    source: 'Stanford Commencement Address, 2005',
    sourceUrl: '',
    align: 'left',
  } as QuoteContent),
  columns: JSON.stringify({
    columns: [
      { id: 'col-1', content: '## 左侧栏目\n\n这里是左侧栏目的内容，支持 **Markdown** 语法。' },
      { id: 'col-2', content: '## 右侧栏目\n\n这里是右侧栏目的内容，可以放置任意富文本。' },
    ],
    gap: 'md',
    stackedOnMobile: true,
  } as ColumnsContent),
  button: JSON.stringify({
    text: '点击这里',
    url: '#',
    style: 'primary',
    size: 'md',
    align: 'left',
    openInNewTab: false,
    fullWidth: false,
  } as ButtonContent),
  heading: JSON.stringify({
    text: '标题文本',
    level: 2,
    align: 'left',
    id: '',
  } as HeadingContent),
  list: JSON.stringify({
    items: ['第一项内容', '第二项内容', '第三项内容'],
    ordered: false,
    start: 1,
  } as ListContent),
  code: JSON.stringify({
    code: 'function greet(name: string) {\n  console.log(`Hello, ${name}!`);\n}\n\ngreet("World");',
    language: 'typescript',
    title: '',
    showLineNumbers: true,
  } as CodeContent),
  math: JSON.stringify({
    latex: 'E = mc^2',
    display: true,
    caption: '',
  } as MathContent),
  card: JSON.stringify({
    title: '卡片标题',
    text: '这是卡片的描述文本，可以简要介绍链接指向的内容。',
    image: 'https://picsum.photos/seed/card-block/600/338',
    link: '#',
    linkText: '了解更多',
    imagePosition: 'top',
  } as CardContent),
  charts: JSON.stringify({
    title: '数据图表',
    chartType: 'bar',
    showLegend: true,
    showValues: true,
    data: [
      { label: '一月', value: 120 },
      { label: '二月', value: 200 },
      { label: '三月', value: 150 },
      { label: '四月', value: 310 },
    ],
  } as ChartsContent),
};

export const BLOCK_LABELS: Record<BlockType, string> = {
  hero: '英雄横幅',
  features: '功能特性',
  stats: '数据统计',
  cta: '行动号召',
  gallery: '图片画廊',
  testimonials: '客户评价',
  faq: '常见问题',
  markdown: 'Markdown',
  html: '自定义HTML',
  spacer: '间距',
  divider: '分隔线',
  pricing: '价格方案',
  timeline: '时间线',
  team: '团队成员',
  contact_form: '联系表单',
  map_embed: '地图嵌入',
  counter: '计数器',
  cta_video: '视频号召',
  newsletter: '邮件订阅',
  tabs: '选项卡',
  accordion: '手风琴',
  progress: '进度条',
  alert: '提示框',
  audio: '音频播放',
  toc: '目录',
  code_preview: '代码预览',
  embed: '嵌入内容',
  rating: '评分',
  steps: '步骤',
  table: '表格',
  video: '视频',
  quote: '引用',
  columns: '分栏',
  button: '按钮',
  heading: '标题',
  list: '列表',
  code: '代码块',
  math: '数学公式',
  card: '卡片',
  charts: '图表',
};

export const BLOCK_ICONS: Record<BlockType, string> = {
  hero: 'Sparkles',
  features: 'Grid3X3',
  stats: 'BarChart3',
  cta: 'MousePointerClick',
  gallery: 'Image',
  testimonials: 'Quote',
  faq: 'HelpCircle',
  markdown: 'FileText',
  html: 'Code2',
  spacer: 'MoveVertical',
  divider: 'Minus',
  pricing: 'CreditCard',
  timeline: 'Clock',
  team: 'Users',
  contact_form: 'Mail',
  map_embed: 'MapPin',
  counter: 'Hash',
  cta_video: 'Play',
  newsletter: 'MailOpen',
  tabs: 'Columns',
  accordion: 'ChevronDownSquare',
  progress: 'Loader',
  alert: 'AlertTriangle',
  audio: 'Music',
  toc: 'List',
  code_preview: 'CodeXml',
  embed: 'Globe',
  rating: 'Star',
  steps: 'ListOrdered',
  table: 'Table',
  video: 'Video',
  quote: 'Quote',
  columns: 'Columns',
  button: 'MousePointerClick',
  heading: 'Heading',
  list: 'List',
  code: 'Code2',
  math: 'Sigma',
  card: 'CreditCard',
  charts: 'BarChart3',
};
