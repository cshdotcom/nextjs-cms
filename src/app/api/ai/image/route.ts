import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { getAIModelConfig } from '@/lib/ai-config';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * AI 图像生成 / 图像理解 API
 *
 * POST { prompt, size?, n? }                      -> 文生图，返回 { success, images: [{ url, prompt, size }] }
 * POST { action: 'understand', image, prompt? }   -> 图像理解，返回 { success, description }
 *
 * 注意：z-ai-web-dev-sdk 的 ZAI.create() 不接受 apiKey/baseUrl 参数，
 * 凭证统一从 SDK 环境配置（./.z-ai-config | ~/.z-ai-config | /etc/.z-ai-config）读取。
 * 本路由仅透传后台配置的模型名称（model），apiKey/baseUrl 无法按调用覆盖。
 */

/** Roles allowed to generate images (readers/contributors cannot) */
const ALLOWED_ROLES = ['superadmin', 'admin', 'editor', 'author'];

/** Generated images are persisted under public/uploads/ai/ */
const AI_IMAGE_DIR = path.join(process.cwd(), 'public', 'uploads', 'ai');

/** Hard cap on images per request (each call is billed separately) */
const MAX_IMAGES_PER_REQUEST = 4;
const MAX_PROMPT_LENGTH = 2000;

/** Sizes supported by z-ai-web-dev-sdk images.generations.create */
const ALLOWED_SIZES = [
  '1024x1024',
  '768x1344',
  '864x1152',
  '1344x768',
  '1152x864',
  '1440x720',
  '720x1440',
] as const;
type ImageSize = (typeof ALLOWED_SIZES)[number];

function stripDataUrlPrefix(base64: string): string {
  return base64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
}

/** Detect image format from magic bytes (the API may return JPEG/WebP even for png requests) */
function detectImageExt(buffer: Buffer): string {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString() === 'RIFF' && buffer.subarray(8, 12).toString() === 'WEBP') return 'webp';
  if (buffer.length >= 6 && ['GIF87a', 'GIF89a'].includes(buffer.subarray(0, 6).toString())) return 'gif';
  return 'png';
}

export async function POST(request: Request) {
  try {
    // ----- Auth (same pattern as /api/media/upload) -----
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: '未授权，请先登录' }, { status: 401 });
    }
    const adminId = (session.user as { adminId?: string }).adminId;
    const role = (session.user as { role?: string }).role;
    if (!adminId || !role || !ALLOWED_ROLES.includes(role)) {
      return NextResponse.json({ error: '没有AI图像生成权限' }, { status: 403 });
    }

    // ----- Parse body -----
    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: '请求体必须为 JSON 对象' }, { status: 400 });
    }

    const action = body.action === 'understand' ? 'understand' : 'generate';
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';

    if (action === 'understand') {
      return handleUnderstand(body, prompt);
    }
    return handleGenerate(body, prompt);
  } catch (error: unknown) {
    console.error('AI Image error:', error);
    const errMsg = error instanceof Error ? error.message : 'AI 图像生成失败';
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}

// ============ 文生图 ============
async function handleGenerate(
  body: Record<string, unknown>,
  prompt: string
): Promise<NextResponse> {
  if (!prompt) {
    return NextResponse.json({ error: '提示词（prompt）不能为空' }, { status: 400 });
  }
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return NextResponse.json(
      { error: `提示词过长，最多 ${MAX_PROMPT_LENGTH} 个字符` },
      { status: 400 }
    );
  }

  // Validate size against SDK-supported list
  let size: ImageSize = '1024x1024';
  if (body.size !== undefined) {
    if (!ALLOWED_SIZES.includes(body.size as ImageSize)) {
      return NextResponse.json(
        {
          error: `不支持的图片尺寸，可选值：${ALLOWED_SIZES.join(', ')}`,
        },
        { status: 400 }
      );
    }
    size = body.size as ImageSize;
  }

  // Number of images (SDK generates one per call)
  let n = 1;
  if (body.n !== undefined) {
    n = Math.floor(Number(body.n));
    if (!Number.isFinite(n) || n < 1) n = 1;
    if (n > MAX_IMAGES_PER_REQUEST) n = MAX_IMAGES_PER_REQUEST;
  }

  // Read image capability config (model name passthrough)
  const modelConfig = await getAIModelConfig('image');
  if (!modelConfig.model) {
    return NextResponse.json(
      { error: '请先在设置中配置图像生成模型' },
      { status: 400 }
    );
  }

  // ZAI.create() reads credentials (apiKey/baseUrl) from the SDK environment
  // config file; only the model name can be passed per-call.
  const ZAI = (await import('z-ai-web-dev-sdk')).default;
  const zai = await ZAI.create();

  const images: Array<{ url: string; prompt: string; size: string }> = [];

  for (let i = 0; i < n; i++) {
    const result = await zai.images.generations.create({
      model: modelConfig.model,
      prompt,
      size,
    });

    const base64 = result?.data?.[0]?.base64;
    if (!base64) {
      // Nothing generated (possibly blocked by content filter)
      const filtered = Array.isArray(result?.content_filter) && result.content_filter.length > 0;
      throw new Error(
        filtered ? '图片被内容安全策略拦截，请调整提示词后重试' : 'AI 未返回图片数据'
      );
    }

    // Persist base64 image to public/uploads/ai/<uuid>.<ext>
    const buffer = Buffer.from(stripDataUrlPrefix(base64), 'base64');
    const filename = `${randomUUID()}.${detectImageExt(buffer)}`;
    await fs.mkdir(AI_IMAGE_DIR, { recursive: true });
    await fs.writeFile(path.join(AI_IMAGE_DIR, filename), buffer);

    images.push({ url: `/uploads/ai/${filename}`, prompt, size });
  }

  return NextResponse.json({ success: true, images });
}

// ============ 图像理解（Vision） ============
async function handleUnderstand(
  body: Record<string, unknown>,
  prompt: string
): Promise<NextResponse> {
  const image = typeof body.image === 'string' ? body.image.trim() : '';
  if (!image) {
    return NextResponse.json({ error: '请上传需要理解的图片' }, { status: 400 });
  }
  // Accept data URLs (base64) or http(s) URLs
  if (!image.startsWith('data:image/') && !image.startsWith('http')) {
    return NextResponse.json({ error: '图片格式不支持，请上传图片文件或提供图片链接' }, { status: 400 });
  }

  const question = prompt || '请详细描述这张图片的内容。';

  const modelConfig = await getAIModelConfig('vision');
  if (!modelConfig.model) {
    return NextResponse.json(
      { error: '请先在设置中配置视觉理解模型' },
      { status: 400 }
    );
  }

  const ZAI = (await import('z-ai-web-dev-sdk')).default;
  const zai = await ZAI.create();

  const result = await zai.chat.completions.createVision({
    model: modelConfig.model,
    messages: [
      {
        role: 'user',
        content: [
          { type: 'image_url', image_url: { url: image } },
          { type: 'text', text: question },
        ],
      },
    ],
    stream: false,
  });

  let description = '';
  if (result && typeof result === 'object' && 'choices' in result) {
    const choices = result.choices as Array<{ message?: { content?: string } }>;
    description = choices[0]?.message?.content || '';
  } else if (typeof result === 'string') {
    description = result;
  }

  if (!description) {
    return NextResponse.json({ error: 'AI 未能识别图片内容' }, { status: 500 });
  }

  return NextResponse.json({ success: true, description });
}
