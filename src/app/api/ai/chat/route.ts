import { db } from '@/lib/db';
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAIConfig, getProviderBaseUrl } from '@/lib/ai-config';

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { messages, settings, modelType } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: '消息不能为空' }, { status: 400 });
    }

    // Get AI settings from unified config
    let aiSettings = settings;
    if (!aiSettings) {
      const config = await getAIConfig();
      const type = modelType || 'text';
      let modelConfig = config.textModel;

      if (type === 'image') modelConfig = config.imageModel;
      else if (type === 'vision') modelConfig = config.visionModel;
      else if (type === 'speech') modelConfig = config.speechModel;

      aiSettings = {
        provider: modelConfig.provider,
        apiKey: modelConfig.apiKey,
        model: modelConfig.model,
        customBaseUrl: modelConfig.customBaseUrl,
        temperature: config.temperature,
        maxTokens: config.maxTokens,
        systemPrompt: config.systemPrompt,
        stream: config.stream,
      };
    } else {
      // If settings were provided (from AI assistant page), also check for multi-model config
      const type = modelType || 'text';
      if (aiSettings.modelConfigs && aiSettings.modelConfigs[type]) {
        const typeConfig = aiSettings.modelConfigs[type];
        if (typeConfig.provider) aiSettings.provider = typeConfig.provider;
        if (typeConfig.apiKey) aiSettings.apiKey = typeConfig.apiKey;
        if (typeConfig.model) aiSettings.model = typeConfig.model;
        if (typeConfig.customBaseUrl) aiSettings.customBaseUrl = typeConfig.customBaseUrl;
      }
    }

    const provider = aiSettings.provider || 'zhipu';
    const apiKey = aiSettings.apiKey || '';
    const modelName = aiSettings.model || '';
    const customBaseUrl = aiSettings.customBaseUrl || '';
    const systemPrompt = aiSettings.systemPrompt || '你是一个智能助手，帮助用户解答问题。';
    const temperature = aiSettings.temperature ?? 0.7;
    const maxTokens = aiSettings.maxTokens || 2048;
    const stream = aiSettings.stream !== false;

    // Build messages array with system prompt
    const chatMessages = [
      { role: 'system' as const, content: systemPrompt },
      ...messages.map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ];

    // Use ZAI SDK.
    // NOTE: ZAI.create() accepts no arguments - apiKey/baseUrl are read from the
    // SDK environment config (.z-ai-config in cwd/home//etc), NOT from the admin
    // AI settings. Only the configured model name is passed through per-call.
    const ZAI = (await import('z-ai-web-dev-sdk')).default;
    const zai = await ZAI.create();

    if (stream) {
      // Streaming response
      const result = await zai.chat.completions.create({
        model: modelName || undefined,
        messages: chatMessages,
        stream: true,
        temperature,
        max_tokens: maxTokens,
      });

      // Forward the stream
      const encoder = new TextEncoder();
      const readableStream = new ReadableStream({
        async start(controller) {
          try {
            // Handle both streaming and non-streaming responses
            if (result && typeof result === 'object' && Symbol.asyncIterator in result) {
              for await (const chunk of result as AsyncIterable<unknown>) {
                const data = JSON.stringify(chunk);
                controller.enqueue(encoder.encode(`data: ${data}\n\n`));
              }
            } else {
              // Non-streaming response
              const data = JSON.stringify(result);
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
            controller.enqueue(encoder.encode('data: [DONE]\n\n'));
            controller.close();
          } catch (error: unknown) {
            const errMsg = error instanceof Error ? error.message : 'Stream error';
            const errorData = JSON.stringify({ error: errMsg });
            controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
            controller.close();
          }
        },
      });

      return new Response(readableStream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive',
        },
      });
    } else {
      // Non-streaming response
      const result = await zai.chat.completions.create({
        model: modelName || undefined,
        messages: chatMessages,
        stream: false,
        temperature,
        max_tokens: maxTokens,
      });

      return NextResponse.json(result);
    }
  } catch (error: unknown) {
    console.error('AI Chat error:', error);
    const errMsg = error instanceof Error ? error.message : 'AI 请求失败';
    return NextResponse.json(
      { error: errMsg },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve AI settings
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const config = await getAIConfig();

    return NextResponse.json({
      provider: config.textModel.provider,
      apiKey: config.textModel.apiKey,
      model: config.textModel.model,
      customBaseUrl: config.textModel.customBaseUrl,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
      systemPrompt: config.systemPrompt,
      stream: config.stream,
      modelConfigs: {
        text: config.textModel,
        image: config.imageModel,
        vision: config.visionModel,
        speech: config.speechModel,
      },
    });
  } catch (error) {
    console.error('Failed to fetch AI settings:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}

// PUT endpoint to save AI settings
export async function PUT(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const settings = await request.json();
    await db.siteConfig.upsert({
      where: { key: 'ai_settings' },
      update: { value: JSON.stringify(settings) },
      create: { key: 'ai_settings', value: JSON.stringify(settings) },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Failed to save AI settings:', error);
    return NextResponse.json({ error: 'Failed' }, { status: 500 });
  }
}
