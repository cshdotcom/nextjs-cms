import { db } from '@/lib/db';

// AI configuration interface
export interface AIModelConfig {
  provider: string;
  model: string;
  apiKey: string;
  customBaseUrl?: string;
}

export interface AIConfig {
  // Default text model
  textModel: AIModelConfig;
  // Default image model
  imageModel: AIModelConfig;
  // Default vision model
  visionModel: AIModelConfig;
  // Default speech model
  speechModel: AIModelConfig;
  // Global settings
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  stream: boolean;
}

// Provider base URL mapping
const PROVIDER_BASE_URLS: Record<string, string> = {
  openai: 'https://api.openai.com/v1',
  zhipu: 'https://open.bigmodel.cn/api/paas/v4',
  deepseek: 'https://api.deepseek.com/v1',
  doubao: 'https://ark.cn-beijing.volces.com/api/v3',
  wenxin: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop',
};

export function getProviderBaseUrl(provider: string, customBaseUrl?: string): string {
  if (provider === 'custom') {
    return customBaseUrl || '';
  }
  return PROVIDER_BASE_URLS[provider] || PROVIDER_BASE_URLS.openai;
}

// Get the unified AI config from site config (DB)
export async function getAIConfig(): Promise<AIConfig> {
  // Read ai_settings JSON key
  const config = await db.siteConfig.findUnique({ where: { key: 'ai_settings' } });
  let aiSettings: Record<string, unknown> = {};
  if (config) {
    try {
      aiSettings = JSON.parse(config.value);
    } catch {
      aiSettings = {};
    }
  }

  // Also read from individual site-config keys and merge
  const individualKeys = [
    'ai_provider', 'ai_api_key', 'ai_model', 'ai_base_url',
    'ai_temperature', 'ai_max_tokens', 'ai_system_prompt',
    'ai_text_provider', 'ai_text_model', 'ai_text_api_key', 'ai_text_base_url',
    'ai_image_provider', 'ai_image_model', 'ai_image_api_key', 'ai_image_base_url',
    'ai_vision_provider', 'ai_vision_model', 'ai_vision_api_key', 'ai_vision_base_url',
    'ai_speech_provider', 'ai_speech_model', 'ai_speech_api_key', 'ai_speech_base_url',
  ];
  const individualConfigs = await db.siteConfig.findMany({ where: { key: { in: individualKeys } } });
  const configMap: Record<string, string> = {};
  for (const c of individualConfigs) {
    configMap[c.key] = c.value;
  }

  // Merge individual keys into aiSettings (individual keys take precedence)
  if (configMap.ai_provider) aiSettings.provider = configMap.ai_provider;
  if (configMap.ai_api_key) aiSettings.apiKey = configMap.ai_api_key;
  if (configMap.ai_model) aiSettings.model = configMap.ai_model;
  if (configMap.ai_base_url) aiSettings.customBaseUrl = configMap.ai_base_url;
  if (configMap.ai_temperature) aiSettings.temperature = parseFloat(configMap.ai_temperature);
  if (configMap.ai_max_tokens) aiSettings.maxTokens = parseInt(configMap.ai_max_tokens);
  if (configMap.ai_system_prompt) aiSettings.systemPrompt = configMap.ai_system_prompt;

  // Helper: resolve model config for a specific use case type
  const resolveModelConfig = (
    type: 'text' | 'image' | 'vision' | 'speech',
  ): AIModelConfig => {
    // Check modelConfigs in ai_settings first
    const modelConfigs = aiSettings.modelConfigs as Record<string, Record<string, string>> | undefined;
    const typeConfig = modelConfigs?.[type];

    // Check individual keys for this type
    const typePrefix = type === 'text' ? '' : `${type}_`;
    // For non-text types, check dedicated keys
    let provider = '';
    let model = '';
    let apiKey = '';
    let customBaseUrl = '';

    if (type === 'text') {
      provider = configMap.ai_text_provider || typeConfig?.provider || (aiSettings.provider as string) || 'zhipu';
      model = configMap.ai_text_model || typeConfig?.model || (aiSettings.model as string) || '';
      apiKey = configMap.ai_text_api_key || typeConfig?.apiKey || (aiSettings.apiKey as string) || '';
      customBaseUrl = configMap.ai_text_base_url || typeConfig?.customBaseUrl || (aiSettings.customBaseUrl as string) || '';
    } else if (type === 'image') {
      provider = configMap.ai_image_provider || typeConfig?.provider || (aiSettings.provider as string) || 'zhipu';
      model = configMap.ai_image_model || typeConfig?.model || '';
      apiKey = configMap.ai_image_api_key || typeConfig?.apiKey || (aiSettings.apiKey as string) || '';
      customBaseUrl = configMap.ai_image_base_url || typeConfig?.customBaseUrl || '';
    } else if (type === 'vision') {
      provider = configMap.ai_vision_provider || typeConfig?.provider || (aiSettings.provider as string) || 'zhipu';
      model = configMap.ai_vision_model || typeConfig?.model || '';
      apiKey = configMap.ai_vision_api_key || typeConfig?.apiKey || (aiSettings.apiKey as string) || '';
      customBaseUrl = configMap.ai_vision_base_url || typeConfig?.customBaseUrl || '';
    } else if (type === 'speech') {
      provider = configMap.ai_speech_provider || typeConfig?.provider || (aiSettings.provider as string) || 'zhipu';
      model = configMap.ai_speech_model || typeConfig?.model || '';
      apiKey = configMap.ai_speech_api_key || typeConfig?.apiKey || (aiSettings.apiKey as string) || '';
      customBaseUrl = configMap.ai_speech_base_url || typeConfig?.customBaseUrl || '';
    }

    return {
      provider,
      model,
      apiKey,
      customBaseUrl: customBaseUrl || undefined,
    };
  };

  return {
    textModel: resolveModelConfig('text'),
    imageModel: resolveModelConfig('image'),
    visionModel: resolveModelConfig('vision'),
    speechModel: resolveModelConfig('speech'),
    systemPrompt: (aiSettings.systemPrompt as string) || '你是一个智能助手，帮助用户解答问题。',
    temperature: (aiSettings.temperature as number) ?? 0.7,
    maxTokens: (aiSettings.maxTokens as number) || 2048,
    stream: aiSettings.stream !== false,
  };
}

// Get model config for a specific use case
export async function getAIModelConfig(type: 'text' | 'image' | 'vision' | 'speech'): Promise<AIModelConfig> {
  const config = await getAIConfig();
  switch (type) {
    case 'image': return config.imageModel;
    case 'vision': return config.visionModel;
    case 'speech': return config.speechModel;
    default: return config.textModel;
  }
}
