import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAIConfig } from '@/lib/ai-config';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { articleId } = body;

    if (!articleId) {
      return NextResponse.json({ error: '文章ID不能为空' }, { status: 400 });
    }

    // Fetch article content
    const article = await db.article.findUnique({
      where: { id: articleId },
      select: { title: true, content: true },
    });

    if (!article) {
      return NextResponse.json({ error: '文章不存在' }, { status: 404 });
    }

    // Strip HTML tags for summary
    const plainText = article.content
      .replace(/<[^>]*>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 3000); // Limit content length

    if (!plainText || plainText.length < 10) {
      return NextResponse.json({ error: '文章内容太短，无法生成摘要' }, { status: 400 });
    }

    // Get AI config
    const config = await getAIConfig();
    const modelConfig = config.textModel;

    if (!modelConfig.apiKey) {
      return NextResponse.json({ error: '请先在设置中配置AI API Key' }, { status: 400 });
    }

    // Use ZAI SDK for summary generation.
    // NOTE: ZAI.create() accepts no arguments - apiKey/baseUrl are read from the
    // SDK environment config (.z-ai-config in cwd/home//etc), NOT from the admin
    // AI settings. Only the configured model name is passed through per-call.
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    const result = await zai.chat.completions.create({
      model: modelConfig.model || undefined,
      messages: [
        {
          role: 'system',
          content: '你是一个专业的内容摘要生成器。请根据提供的文章标题和内容，生成一段简洁、准确、信息丰富的摘要。摘要应包含文章的核心要点，长度在100-200字之间，使用中文。不要包含任何前缀语如"本文"、"这篇文章"等，直接描述内容。',
        },
        {
          role: 'user',
          content: `文章标题：${article.title}\n\n文章内容：${plainText}`,
        },
      ],
      temperature: 0.3,
      max_tokens: 500,
      stream: false,
    });

    // Extract the summary from the response
    let summary = '';
    if (result && typeof result === 'object' && 'choices' in result) {
      const choices = result.choices as Array<{ message?: { content?: string } }>;
      summary = choices[0]?.message?.content || '';
    } else if (typeof result === 'string') {
      summary = result;
    }

    if (!summary) {
      return NextResponse.json({ error: 'AI未能生成摘要' }, { status: 500 });
    }

    // Save AI summary to article
    const now = new Date();
    await db.article.update({
      where: { id: articleId },
      data: {
        aiSummary: summary,
        aiSummaryAt: now,
      },
    });

    return NextResponse.json({
      summary,
      aiSummaryAt: now.toISOString(),
    });
  } catch (error: unknown) {
    console.error('AI Summary error:', error);
    const errMsg = error instanceof Error ? error.message : 'AI 摘要生成失败';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
