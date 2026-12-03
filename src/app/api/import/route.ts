import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { XMLParser } from 'fast-xml-parser';

// Helper: Convert Markdown to simple HTML
function markdownToHtml(md: string): string {
  let html = md;
  // Code blocks
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>');
  // Inline code
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Headers
  html = html.replace(/^######\s+(.+)$/gm, '<h6>$1</h6>');
  html = html.replace(/^#####\s+(.+)$/gm, '<h5>$1</h5>');
  html = html.replace(/^####\s+(.+)$/gm, '<h4>$1</h4>');
  html = html.replace(/^###\s+(.+)$/gm, '<h3>$1</h3>');
  html = html.replace(/^##\s+(.+)$/gm, '<h2>$1</h2>');
  html = html.replace(/^#\s+(.+)$/gm, '<h1>$1</h1>');
  // Bold & Italic
  html = html.replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>');
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>');
  // Links
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  // Images
  html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" />');
  // Blockquotes
  html = html.replace(/^>\s+(.+)$/gm, '<blockquote>$1</blockquote>');
  // Unordered lists
  html = html.replace(/^[-*]\s+(.+)$/gm, '<li>$1</li>');
  html = html.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>');
  // Horizontal rule
  html = html.replace(/^---$/gm, '<hr />');
  // Paragraphs - wrap remaining lines
  html = html.replace(/^(?!<[hupblo]|<li|<hr|<pre|<code|<ul|<ol|<blockquote)(.+)$/gm, '<p>$1</p>');
  // Clean up newlines
  html = html.replace(/\n{2,}/g, '\n');
  return html;
}

// Helper: Extract slug from title
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fa5-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    || `imported-${Date.now()}`;
}

// Helper: Download and re-upload external images
async function downloadAndReuploadImage(imageUrl: string): Promise<string> {
  try {
    const res = await fetch(imageUrl, { signal: AbortSignal.timeout(10000) });
    if (!res.ok) return imageUrl;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return imageUrl;

    const buffer = Buffer.from(await res.arrayBuffer());
    const ext = contentType.split('/')[1] || 'jpg';
    const uniqueName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await mkdir(uploadsDir, { recursive: true });
    await writeFile(path.join(uploadsDir, uniqueName), buffer);

    return `/uploads/${uniqueName}`;
  } catch {
    return imageUrl;
  }
}

// Helper: Process content images - download external images and re-upload
async function processContentImages(html: string): Promise<string> {
  const imgRegex = /src=["']([^"']+)["']/g;
  const matches = [...html.matchAll(imgRegex)];
  let processed = html;

  for (const match of matches) {
    const originalUrl = match[1];
    // Only process external URLs (not already local)
    if (originalUrl.startsWith('http://') || originalUrl.startsWith('https://')) {
      const newUrl = await downloadAndReuploadImage(originalUrl);
      if (newUrl !== originalUrl) {
        processed = processed.replace(`src="${originalUrl}"`, `src="${newUrl}"`);
        processed = processed.replace(`src='${originalUrl}'`, `src='${newUrl}'`);
      }
    }
  }

  return processed;
}

// Import from WordPress JSON format
async function importWordPress(data: Record<string, unknown>, authorId: string) {
  const results = { articles: 0, categories: 0, tags: 0, pages: 0, errors: [] as string[] };

  // WordPress WXR format has rss.channel.item
  const channel = (data as any).rss?.channel || data;
  const items = Array.isArray(channel.item) ? channel.item : [channel.item].filter(Boolean);

  // Import categories from wp:category
  const wpCategories = Array.isArray((data as any).rss?.channel?.['wp:category'])
    ? (data as any).rss.channel['wp:category']
    : [];
  for (const cat of wpCategories) {
    try {
      const name = cat['wp:cat_name']?.['#text'] || cat['wp:cat_name'] || '';
      const slug = cat['wp:category_nicename']?.['#text'] || cat['wp:category_nicename'] || slugify(name);
      if (!name) continue;
      const existing = await db.category.findUnique({ where: { slug } });
      if (!existing) {
        await db.category.create({ data: { name, slug } });
        results.categories++;
      }
    } catch (e) {
      results.errors.push(`WP分类: ${e instanceof Error ? e.message : '未知错误'}`);
    }
  }

  // Import tags from wp:tag
  const wpTags = Array.isArray((data as any).rss?.channel?.['wp:tag'])
    ? (data as any).rss.channel['wp:tag']
    : [];
  for (const tag of wpTags) {
    try {
      const name = tag['wp:tag_name']?.['#text'] || tag['wp:tag_name'] || '';
      const slug = tag['wp:tag_slug']?.['#text'] || tag['wp:tag_slug'] || slugify(name);
      if (!name) continue;
      const existing = await db.tag.findUnique({ where: { slug } });
      if (!existing) {
        await db.tag.create({ data: { name, slug } });
        results.tags++;
      }
    } catch (e) {
      results.errors.push(`WP标签: ${e instanceof Error ? e.message : '未知错误'}`);
    }
  }

  // Import posts
  for (const item of items) {
    try {
      const postType = item['wp:post_type'] || 'post';
      const postStatus = item['wp:status'] || 'draft';

      if (postType === 'page') {
        // Import as page
        const title = item.title?.['#text'] || item.title || '';
        const slug = item['wp:post_name']?.['#text'] || item['wp:post_name'] || slugify(title);
        const contentEncoded = item['content:encoded']?.['#text'] || item['content:encoded'] || '';

        if (!title || !slug) continue;
        const existing = await db.page.findUnique({ where: { slug } });
        if (existing) continue;

        const processedContent = await processContentImages(contentEncoded);
        await db.page.create({
          data: {
            title,
            slug,
            published: postStatus === 'publish',
            blocks: [{
              type: 'html',
              content: JSON.stringify({ content: processedContent }),
              order: 0,
            }].map(b => ({ ...b })),
          },
        });
        results.pages++;
      } else if (postType === 'post' || postType === 'attachment') {
        if (postType === 'attachment') continue; // Skip attachments for now

        const title = item.title?.['#text'] || item.title || '';
        const slug = item['wp:post_name']?.['#text'] || item['wp:post_name'] || slugify(title);
        const contentEncoded = item['content:encoded']?.['#text'] || item['content:encoded'] || '';
        const excerptEncoded = item['excerpt:encoded']?.['#text'] || item['excerpt:encoded'] || '';

        if (!title) continue;
        const existing = await db.article.findUnique({ where: { slug } });
        if (existing) continue;

        // Process images in content
        const processedContent = await processContentImages(contentEncoded);

        // Get category
        let categoryId: string | null = null;
        const categories = Array.isArray(item.category) ? item.category : [item.category].filter(Boolean);
        for (const cat of categories) {
          if (cat?.['@_domain'] === 'category' || cat?.['@domain'] === 'category') {
            const catName = cat['#text'] || '';
            if (catName) {
              const dbCat = await db.category.findFirst({ where: { name: catName } });
              if (dbCat) categoryId = dbCat.id;
            }
          }
        }

        // Get tags
        const tagIds: string[] = [];
        for (const cat of categories) {
          if (cat?.['@_domain'] === 'post_tag' || cat?.['@domain'] === 'post_tag') {
            const tagName = cat['#text'] || '';
            if (tagName) {
              const dbTag = await db.tag.findFirst({ where: { name: tagName } });
              if (dbTag) tagIds.push(dbTag.id);
            }
          }
        }

        const pubDate = item.pubDate ? new Date(item.pubDate) :
          item['wp:post_date'] ? new Date(item['wp:post_date']) : null;

        await db.article.create({
          data: {
            title,
            slug,
            content: processedContent,
            excerpt: excerptEncoded || null,
            published: postStatus === 'publish',
            authorId,
            categoryId,
            publishedAt: postStatus === 'publish' ? (pubDate || new Date()) : null,
            tags: tagIds.length ? { connect: tagIds.map(id => ({ id })) } : undefined,
          },
        });
        results.articles++;
      }
    } catch (e) {
      results.errors.push(`WP文章: ${e instanceof Error ? e.message : '未知错误'}`);
    }
  }

  return results;
}

// Import from Markdown content
async function importMarkdown(mdContent: string, authorId: string) {
  const results = { articles: 0, categories: 0, tags: 0, pages: 0, errors: [] as string[] };

  try {
    // Parse frontmatter if present
    let frontmatter: Record<string, any> = {};
    let body = mdContent;

    if (mdContent.startsWith('---')) {
      const fmEnd = mdContent.indexOf('---', 3);
      if (fmEnd > 0) {
        const fmText = mdContent.slice(3, fmEnd).trim();
        body = mdContent.slice(fmEnd + 3).trim();

        // Simple YAML parsing
        for (const line of fmText.split('\n')) {
          const colonIdx = line.indexOf(':');
          if (colonIdx > 0) {
            const key = line.slice(0, colonIdx).trim();
            const value = line.slice(colonIdx + 1).trim().replace(/^["']|["']$/g, '');
            if (key === 'tags' || key === 'categories') {
              // Parse arrays like [tag1, tag2] or YAML lists
              if (value.startsWith('[') && value.endsWith(']')) {
                frontmatter[key] = value.slice(1, -1).split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
              } else {
                frontmatter[key] = [value];
              }
            } else {
              frontmatter[key] = value;
            }
          }
        }
      }
    }

    const title = frontmatter.title || '导入的文章';
    const slug = frontmatter.slug || slugify(title);

    // Skip if exists
    const existing = await db.article.findUnique({ where: { slug } });
    if (existing) {
      results.errors.push(`文章 "${title}" 已存在 (slug: ${slug})`);
      return results;
    }

    // Convert markdown to HTML
    const htmlContent = markdownToHtml(body);

    // Process images
    const processedContent = await processContentImages(htmlContent);

    // Get or create category
    let categoryId: string | null = null;
    if (frontmatter.category) {
      const catSlug = slugify(frontmatter.category);
      let cat = await db.category.findUnique({ where: { slug: catSlug } });
      if (!cat) {
        cat = await db.category.create({ data: { name: frontmatter.category, slug: catSlug } });
        results.categories++;
      }
      categoryId = cat.id;
    }

    // Get or create tags
    const tagIds: string[] = [];
    const tagNames: string[] = frontmatter.tags || [];
    for (const tagName of tagNames) {
      if (typeof tagName !== 'string') continue;
      const tagSlug = slugify(tagName);
      let tag = await db.tag.findUnique({ where: { slug: tagSlug } });
      if (!tag) {
        tag = await db.tag.create({ data: { name: tagName, slug: tagSlug } });
        results.tags++;
      }
      tagIds.push(tag.id);
    }

    const published = frontmatter.draft !== 'true' && frontmatter.published !== 'false';
    const pubDate = frontmatter.date ? new Date(frontmatter.date) : null;

    await db.article.create({
      data: {
        title,
        slug,
        content: processedContent,
        excerpt: frontmatter.description || frontmatter.excerpt || null,
        coverImage: frontmatter.cover || frontmatter.image || null,
        published,
        authorId,
        categoryId,
        publishedAt: published ? (pubDate || new Date()) : null,
        tags: tagIds.length ? { connect: tagIds.map(id => ({ id })) } : undefined,
        metaTitle: frontmatter.title || null,
        metaDescription: frontmatter.description || null,
      },
    });
    results.articles++;
  } catch (e) {
    results.errors.push(`Markdown导入: ${e instanceof Error ? e.message : '未知错误'}`);
  }

  return results;
}

// Import from JSON (our export format or generic)
async function importJSON(importData: Record<string, unknown>, authorId: string) {
  const results = { articles: 0, categories: 0, tags: 0, pages: 0, errors: [] as string[] };

  // Import categories first
  if (importData.categories?.length) {
    for (const cat of importData.categories as any[]) {
      try {
        const existing = await db.category.findUnique({ where: { slug: cat.slug } });
        if (!existing) {
          await db.category.create({
            data: {
              name: cat.name,
              slug: cat.slug,
              description: cat.description || null,
              coverImage: cat.coverImage || null,
              sortOrder: cat.sortOrder || 0,
            },
          });
          results.categories++;
        }
      } catch (e) {
        results.errors.push(`分类 ${cat.name}: ${e instanceof Error ? e.message : '未知错误'}`);
      }
    }
  }

  // Import tags
  if (importData.tags?.length) {
    for (const tag of importData.tags as any[]) {
      try {
        const existing = await db.tag.findUnique({ where: { slug: tag.slug } });
        if (!existing) {
          await db.tag.create({
            data: {
              name: tag.name,
              slug: tag.slug,
              color: tag.color || null,
            },
          });
          results.tags++;
        }
      } catch (e) {
        results.errors.push(`标签 ${tag.name}: ${e instanceof Error ? e.message : '未知错误'}`);
      }
    }
  }

  // Import articles
  if (importData.articles?.length) {
    for (const article of importData.articles as any[]) {
      try {
        const existing = await db.article.findUnique({ where: { slug: article.slug } });
        if (existing) continue;

        let categoryId: string | null = null;
        if (article.category?.slug) {
          const cat = await db.category.findUnique({ where: { slug: article.category.slug } });
          if (cat) categoryId = cat.id;
        } else if (article.categorySlug) {
          const cat = await db.category.findUnique({ where: { slug: article.categorySlug } });
          if (cat) categoryId = cat.id;
        }

        const tagIds: string[] = [];
        if (article.tags?.length) {
          for (const tag of article.tags) {
            const t = await db.tag.findUnique({ where: { slug: tag.slug } });
            if (t) tagIds.push(t.id);
          }
        }

        // Process images in content
        const processedContent = article.content
          ? await processContentImages(article.content)
          : '';

        await db.article.create({
          data: {
            title: article.title,
            slug: article.slug,
            subtitle: article.subtitle || null,
            content: processedContent,
            excerpt: article.excerpt || null,
            coverImage: article.coverImage || null,
            published: article.published ?? false,
            featured: article.featured ?? false,
            allowComment: article.allowComment ?? true,
            authorId,
            categoryId,
            publishedAt: article.publishedAt ? new Date(article.publishedAt) : (article.published ? new Date() : null),
            tags: tagIds.length ? { connect: tagIds.map(id => ({ id })) } : undefined,
            customFields: article.customFields?.length
              ? { create: article.customFields.map((f: { key: string; value: string }) => ({ key: f.key, value: f.value })) }
              : undefined,
            metaTitle: article.metaTitle || null,
            metaDescription: article.metaDescription || null,
          },
        });
        results.articles++;
      } catch (e) {
        results.errors.push(`文章 ${article.title}: ${e instanceof Error ? e.message : '未知错误'}`);
      }
    }
  }

  // Import pages
  if (importData.pages?.length) {
    for (const page of importData.pages as any[]) {
      try {
        const existing = await db.page.findUnique({ where: { slug: page.slug } });
        if (existing) continue;

        await db.page.create({
          data: {
            title: page.title,
            slug: page.slug,
            description: page.description || null,
            published: page.published ?? false,
            sortOrder: page.sortOrder || 0,
            blocks: page.blocks?.length
              ? { create: page.blocks.map((b: { type: string; content: string; order: number }, i: number) => ({ type: b.type, content: b.content, order: b.order ?? i })) }
              : undefined,
          },
        });
        results.pages++;
      } catch (e) {
        results.errors.push(`页面 ${page.title}: ${e instanceof Error ? e.message : '未知错误'}`);
      }
    }
  }

  return results;
}

// Helper: Unescape WordPress SQL strings
function unescapeSqlString(str: string): string {
  let result = str;
  // Handle WordPress SQL escape sequences
  result = result.replace(/\\'/g, "'");
  result = result.replace(/\\"/g, '"');
  result = result.replace(/\\\\/g, '\\');
  result = result.replace(/\\0/g, '\0');
  result = result.replace(/\\n/g, '\n');
  result = result.replace(/\\r/g, '\r');
  result = result.replace(/\\t/g, '\t');
  result = result.replace(/\\Z/g, '\x1a'); // Ctrl+Z
  return result;
}

// Helper: Parse WordPress SQL dump
function parseWordPressSql(sql: string) {
  const posts: Array<{
    id: number;
    post_title: string;
    post_content: string;
    post_name: string;
    post_type: string;
    post_status: string;
    post_date: string;
    post_excerpt: string;
    post_parent: number;
  }> = [];
  const terms: Array<{
    term_id: number;
    name: string;
    slug: string;
  }> = [];
  const termTaxonomies: Array<{
    term_taxonomy_id: number;
    term_id: number;
    taxonomy: string;
  }> = [];
  const termRelationships: Array<{
    object_id: number;
    term_taxonomy_id: number;
  }> = [];

  // Parse INSERT statements
  const insertRegex = /INSERT\s+INTO\s+[`"]?(\w+)[`"]?\s*\(([^)]+)\)\s*VALUES\s*([\s\S]*?)(?=;\s*(?:INSERT|CREATE|DROP|ALTER|$))/gi;
  let match;

  while ((match = insertRegex.exec(sql)) !== null) {
    const tableName = match[1].toLowerCase();
    const columnsRaw = match[2];
    const valuesSection = match[3];

    // Parse column names
    const columns = columnsRaw.split(',').map(c => c.trim().replace(/[`"]/g, '').toLowerCase());

    // Parse value tuples - each row is in parentheses
    // We need to handle nested parentheses in strings carefully
    const rowRegex = /\(([\s\S]*?)\)(?:\s*,\s*|\s*$)/g;
    let rowMatch;
    const rows: Array<string[]> = [];

    // Split by value groups more carefully
    // Each VALUES clause can have multiple rows like: (...), (...), (...)
    const valueGroups = valuesSection.trim();
    
    // Simple state machine to parse value tuples
    let depth = 0;
    let currentRow = '';
    let inString = false;
    let stringChar = '';
    
    for (let i = 0; i < valueGroups.length; i++) {
      const ch = valueGroups[i];
      
      if (inString) {
        currentRow += ch;
        if (ch === stringChar && valueGroups[i - 1] !== '\\') {
          inString = false;
        }
        continue;
      }
      
      if (ch === "'" || ch === '"') {
        inString = true;
        stringChar = ch;
        currentRow += ch;
        continue;
      }
      
      if (ch === '(') {
        if (depth === 0) {
          currentRow = '';
        } else {
          currentRow += ch;
        }
        depth++;
        continue;
      }
      
      if (ch === ')') {
        depth--;
        if (depth === 0) {
          // End of a row
          rows.push(parseSqlRow(currentRow));
          currentRow = '';
        } else {
          currentRow += ch;
        }
        continue;
      }
      
      if (depth > 0) {
        currentRow += ch;
      }
    }

    // Process rows based on table name
    if (tableName === 'wp_posts' || tableName.endsWith('_posts')) {
      for (const rowValues of rows) {
        const record: Record<string, string> = {};
        columns.forEach((col, idx) => {
          record[col] = idx < rowValues.length ? rowValues[idx] : '';
        });
        
        const postType = record['post_type'] || 'post';
        if (postType === 'post' || postType === 'page' || postType === 'revision') {
          posts.push({
            id: parseInt(record['id'] || record['post_id'] || '0'),
            post_title: unescapeSqlString(record['post_title'] || ''),
            post_content: unescapeSqlString(record['post_content'] || ''),
            post_name: unescapeSqlString(record['post_name'] || ''),
            post_type: postType,
            post_status: record['post_status'] || 'draft',
            post_date: record['post_date'] || '',
            post_excerpt: unescapeSqlString(record['post_excerpt'] || ''),
            post_parent: parseInt(record['post_parent'] || '0'),
          });
        }
      }
    } else if (tableName === 'wp_terms' || tableName.endsWith('_terms')) {
      for (const rowValues of rows) {
        const record: Record<string, string> = {};
        columns.forEach((col, idx) => {
          record[col] = idx < rowValues.length ? rowValues[idx] : '';
        });
        terms.push({
          term_id: parseInt(record['term_id'] || '0'),
          name: unescapeSqlString(record['name'] || ''),
          slug: unescapeSqlString(record['slug'] || ''),
        });
      }
    } else if (tableName === 'wp_term_taxonomy' || tableName.endsWith('_term_taxonomy')) {
      for (const rowValues of rows) {
        const record: Record<string, string> = {};
        columns.forEach((col, idx) => {
          record[col] = idx < rowValues.length ? rowValues[idx] : '';
        });
        termTaxonomies.push({
          term_taxonomy_id: parseInt(record['term_taxonomy_id'] || '0'),
          term_id: parseInt(record['term_id'] || '0'),
          taxonomy: record['taxonomy'] || '',
        });
      }
    } else if (tableName === 'wp_term_relationships' || tableName.endsWith('_term_relationships')) {
      for (const rowValues of rows) {
        const record: Record<string, string> = {};
        columns.forEach((col, idx) => {
          record[col] = idx < rowValues.length ? rowValues[idx] : '';
        });
        termRelationships.push({
          object_id: parseInt(record['object_id'] || '0'),
          term_taxonomy_id: parseInt(record['term_taxonomy_id'] || '0'),
        });
      }
    }
  }

  return { posts, terms, termTaxonomies, termRelationships };
}

// Helper: Parse a single SQL row into values array
function parseSqlRow(rowStr: string): string[] {
  const values: string[] = [];
  let current = '';
  let inString = false;
  let stringChar = '';
  
  for (let i = 0; i < rowStr.length; i++) {
    const ch = rowStr[i];
    
    if (inString) {
      if (ch === stringChar && rowStr[i - 1] !== '\\') {
        inString = false;
        values.push(current);
        current = '';
      } else if (ch === '\\' && i + 1 < rowStr.length) {
        // Escape sequence - keep the backslash for now, will unescape later
        current += ch + rowStr[i + 1];
        i++;
      } else {
        current += ch;
      }
      continue;
    }
    
    if (ch === "'" || ch === '"') {
      inString = true;
      stringChar = ch;
      continue;
    }
    
    if (ch === ',') {
      values.push(current.trim());
      current = '';
      continue;
    }
    
    current += ch;
  }
  
  // Don't forget the last value
  if (current.trim() !== '' || values.length > 0) {
    values.push(current.trim());
  }
  
  // Clean up NULL values
  return values.map(v => {
    const trimmed = v.trim();
    if (trimmed.toUpperCase() === 'NULL' || trimmed === '') return '';
    return trimmed;
  });
}

// Import from WordPress SQL dump
async function importWordPressSql(sql: string, authorId: string) {
  const results = { articles: 0, categories: 0, tags: 0, pages: 0, errors: [] as string[] };

  try {
    const { posts, terms, termTaxonomies, termRelationships } = parseWordPressSql(sql);

    // Build category and tag maps
    const categoryMap = new Map<number, string>(); // term_id -> category name
    const tagMap = new Map<number, string>(); // term_id -> tag name
    const termIdToTermId = new Map<number, number>(); // term_taxonomy_id -> term_id

    for (const tt of termTaxonomies) {
      termIdToTermId.set(tt.term_taxonomy_id, tt.term_id);
      const term = terms.find(t => t.term_id === tt.term_id);
      if (!term) continue;

      if (tt.taxonomy === 'category') {
        categoryMap.set(tt.term_id, term.name);
        // Create category in DB
        try {
          const catSlug = slugify(term.name) || term.slug;
          const existing = await db.category.findUnique({ where: { slug: catSlug } });
          if (!existing) {
            await db.category.create({ data: { name: term.name, slug: catSlug } });
            results.categories++;
          }
        } catch (e) {
          results.errors.push(`分类 ${term.name}: ${e instanceof Error ? e.message : '未知错误'}`);
        }
      } else if (tt.taxonomy === 'post_tag') {
        tagMap.set(tt.term_id, term.name);
        // Create tag in DB
        try {
          const tagSlug = slugify(term.name) || term.slug;
          const existing = await db.tag.findUnique({ where: { slug: tagSlug } });
          if (!existing) {
            await db.tag.create({ data: { name: term.name, slug: tagSlug } });
            results.tags++;
          }
        } catch (e) {
          results.errors.push(`标签 ${term.name}: ${e instanceof Error ? e.message : '未知错误'}`);
        }
      }
    }

    // Build post->terms mapping
    const postTerms = new Map<number, { categories: number[]; tags: number[] }>();
    for (const rel of termRelationships) {
      if (!postTerms.has(rel.object_id)) {
        postTerms.set(rel.object_id, { categories: [], tags: [] });
      }
      const termId = termIdToTermId.get(rel.term_taxonomy_id) || 0;
      if (categoryMap.has(termId)) {
        postTerms.get(rel.object_id)!.categories.push(termId);
      }
      if (tagMap.has(termId)) {
        postTerms.get(rel.object_id)!.tags.push(termId);
      }
    }

    // Import posts (skip revisions)
    for (const post of posts) {
      try {
        if (post.post_type === 'revision') continue;
        if (post.post_type === 'page') {
          const title = post.post_title;
          const pageSlug = post.post_name || slugify(title);
          if (!title || !pageSlug) continue;
          const existing = await db.page.findUnique({ where: { slug: pageSlug } });
          if (existing) continue;

          const processedContent = await processContentImages(post.post_content);
          await db.page.create({
            data: {
              title,
              slug: pageSlug,
              published: post.post_status === 'publish',
              blocks: [{
                type: 'html',
                content: JSON.stringify({ content: processedContent }),
                order: 0,
              }].map(b => ({ ...b })),
            },
          });
          results.pages++;
        } else if (post.post_type === 'post') {
          const title = post.post_title;
          const articleSlug = post.post_name || slugify(title);
          if (!title) continue;
          const existing = await db.article.findUnique({ where: { slug: articleSlug } });
          if (existing) continue;

          const processedContent = await processContentImages(post.post_content);

          // Get category
          let categoryId: string | null = null;
          const terms = postTerms.get(post.id);
          if (terms && terms.categories.length > 0) {
            const catName = categoryMap.get(terms.categories[0]);
            if (catName) {
              const dbCat = await db.category.findFirst({ where: { name: catName } });
              if (dbCat) categoryId = dbCat.id;
            }
          }

          // Get tags
          const tagIds: string[] = [];
          if (terms && terms.tags.length > 0) {
            for (const tagTermId of terms.tags) {
              const tagName = tagMap.get(tagTermId);
              if (tagName) {
                const dbTag = await db.tag.findFirst({ where: { name: tagName } });
                if (dbTag) tagIds.push(dbTag.id);
              }
            }
          }

          const pubDate = post.post_date ? new Date(post.post_date) : null;
          const isPublished = post.post_status === 'publish';

          await db.article.create({
            data: {
              title,
              slug: articleSlug,
              content: processedContent,
              excerpt: post.post_excerpt || null,
              published: isPublished,
              authorId,
              categoryId,
              publishedAt: isPublished ? (pubDate || new Date()) : null,
              tags: tagIds.length ? { connect: tagIds.map(id => ({ id })) } : undefined,
            },
          });
          results.articles++;
        }
      } catch (e) {
        results.errors.push(`SQL文章: ${e instanceof Error ? e.message : '未知错误'}`);
      }
    }
  } catch (e) {
    results.errors.push(`SQL解析: ${e instanceof Error ? e.message : '未知错误'}`);
  }

  return results;
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权' }, { status: 401 });
    }

    const adminId = (session.user as { adminId?: string }).adminId;
    if (!adminId) {
      return NextResponse.json({ error: '无法获取用户信息' }, { status: 401 });
    }

    const contentType = request.headers.get('content-type') || '';

    // Handle file upload (Markdown or WordPress XML/JSON)
    if (contentType.includes('multipart/form-data') || contentType.includes('text/')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const format = (formData.get('format') as string) || 'auto';

      if (!file) {
        return NextResponse.json({ error: '请选择要导入的文件' }, { status: 400 });
      }

      const text = await file.text();
      let results;

      if (format === 'markdown' || file.name.endsWith('.md') || file.name.endsWith('.markdown')) {
        results = await importMarkdown(text, adminId);
      } else if (format === 'wordpress-sql' || file.name.endsWith('.sql')) {
        // Parse as WordPress SQL dump
        results = await importWordPressSql(text, adminId);
      } else if (format === 'wordpress' || file.name.endsWith('.xml')) {
        // Parse as XML-based WordPress WXR export
        try {
          const parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
            isArray: (name) => {
              // Force these to always be arrays
              if (['item', 'category', 'wp:category', 'wp:tag'].includes(name)) return true;
              return false;
            },
            processEntities: true,
            htmlEntities: true,
          });
          const parsed = parser.parse(text);
          const wpData = parsed.rss?.channel ? parsed : { rss: { channel: parsed } };
          results = await importWordPress(wpData, adminId);
        } catch (xmlError) {
          console.error('XML parse error:', xmlError);
          // If XML parse fails, try JSON as fallback
          try {
            const jsonData = JSON.parse(text);
            results = await importWordPress(jsonData, adminId);
          } catch {
            // Last resort: treat as markdown
            results = await importMarkdown(text, adminId);
          }
        }
      } else {
        // Auto-detect: try SQL, JSON, then Markdown
        // Check if it looks like SQL (contains INSERT INTO)
        if (text.includes('INSERT INTO') && (text.includes('wp_posts') || text.includes('_posts'))) {
          results = await importWordPressSql(text, adminId);
        } else {
          // Try JSON first
          try {
            const data = JSON.parse(text);
            // Check if it's WordPress format
            if (data.rss?.channel) {
            results = await importWordPress(data, adminId);
          } else {
            // Our export format or generic JSON
            const importData = data.data || data;
            results = await importJSON(importData, adminId);
          }
        } catch {
          // If not JSON, treat as Markdown
          results = await importMarkdown(text, adminId);
        }
        }
      }

      // Log import
      await db.systemLog.create({
        data: {
          level: 'info',
          module: 'import',
          action: 'import',
          message: `文件导入完成: ${results.articles}文章, ${results.categories}分类, ${results.tags}标签, ${results.pages}页面`,
          userId: adminId,
        },
      });

      return NextResponse.json(results, { status: 201 });
    }

    // Handle JSON body (legacy API)
    const body = await request.json();
    const importData = body.data;
    const format = body.format || 'json';

    if (!importData) {
      return NextResponse.json({ error: '导入数据为空' }, { status: 400 });
    }

    let results;
    if (format === 'wordpress') {
      results = await importWordPress(importData, adminId);
    } else if (format === 'wordpress-sql') {
      results = await importWordPressSql(typeof importData === 'string' ? importData : JSON.stringify(importData), adminId);
    } else if (format === 'markdown') {
      // Markdown as string in data
      results = await importMarkdown(typeof importData === 'string' ? importData : JSON.stringify(importData), adminId);
    } else {
      results = await importJSON(importData, adminId);
    }

    // Log import
    await db.systemLog.create({
      data: {
        level: 'info',
        module: 'import',
        action: 'import',
        message: `导入完成: ${results.articles}文章, ${results.categories}分类, ${results.tags}标签, ${results.pages}页面`,
        userId: adminId,
      },
    });

    return NextResponse.json(results, { status: 201 });
  } catch (error) {
    console.error('Failed to import:', error);
    return NextResponse.json({ error: '导入失败' }, { status: 500 });
  }
}
