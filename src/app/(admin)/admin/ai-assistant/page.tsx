'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Bot, Send, Settings, Save, Loader2, MessageSquare, Sparkles,
  User, Key, Thermometer, Hash, Zap, RefreshCw, Trash2,
  ChevronLeft, ChevronRight, Globe, Square, Download, Copy,
  FolderPlus, Folder, MoreHorizontal, Pencil, Plus, Eye,
  Mic, Image as ImageIcon, Link, X, Check,
  MessageCircle, Search, Wand2, Upload,
} from 'lucide-react';

// ============ Types ============

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

interface AIConversation {
  id: string;
  title: string;
  category: string;
  messages: ChatMessage[];
  userId: string;
  createdAt: string;
  updatedAt: string;
}

interface ModelConfig {
  provider: string;
  apiKey: string;
  model: string;
  customBaseUrl: string;
}

interface AISettings {
  name: string;
  provider: string;
  apiKey: string;
  model: string;
  customBaseUrl: string;
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  stream: boolean;
  multiTurn: boolean;
  // Capability keys aligned with src/lib/ai-config.ts (text / image / vision / speech)
  modelConfigs: {
    text: ModelConfig;
    image: ModelConfig;
    vision: ModelConfig;
    speech: ModelConfig;
  };
}

/** SDK-supported image sizes (z-ai-web-dev-sdk images.generations.create) */
const imageSizeOptions = [
  { value: '1024x1024', label: '方形 1024×1024' },
  { value: '768x1344', label: '竖版 768×1344' },
  { value: '864x1152', label: '竖版 864×1152' },
  { value: '1344x768', label: '横版 1344×768' },
  { value: '1152x864', label: '横版 1152×864' },
  { value: '1440x720', label: '宽屏 1440×720' },
  { value: '720x1440', label: '长竖版 720×1440' },
] as const;

interface GeneratedImage {
  url: string;
  prompt: string;
  size: string;
  createdAt: string;
}

type MainMode = 'chat' | 'image' | 'vision';

const defaultModelConfig: ModelConfig = {
  provider: 'openai',
  apiKey: '',
  model: '',
  customBaseUrl: '',
};

const defaultSettings: AISettings = {
  name: 'AI助手',
  provider: 'zhipu',
  apiKey: '',
  model: '',
  customBaseUrl: '',
  systemPrompt: '你是一个智能助手，帮助用户解答问题。请用中文回答。',
  temperature: 0.7,
  maxTokens: 2048,
  stream: true,
  multiTurn: true,
  modelConfigs: {
    text: { ...defaultModelConfig },
    image: { ...defaultModelConfig },
    vision: { ...defaultModelConfig },
    speech: { ...defaultModelConfig },
  },
};

const providerOptions = [
  { value: 'openai', label: 'OpenAI', baseUrl: 'https://api.openai.com/v1' },
  { value: 'zhipu', label: '智谱AI', baseUrl: 'https://open.bigmodel.cn/api/paas/v4' },
  { value: 'deepseek', label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1' },
  { value: 'doubao', label: '豆包大模型', baseUrl: 'https://ark.cn-beijing.volces.com/api/v3' },
  { value: 'wenxin', label: '文心一言', baseUrl: 'https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop' },
  { value: 'custom', label: '自定义 OpenAI 兼容', baseUrl: '' },
];

// ============ Sub-components ============

function ModelConfigSection({
  title,
  icon: Icon,
  config,
  onChange,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  config: ModelConfig;
  onChange: (config: ModelConfig) => void;
}) {
  return (
    <div className="space-y-3 p-3 rounded-lg bg-zinc-800/40 border border-zinc-700/50">
      <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
        <Icon className="h-4 w-4 text-emerald-400" />
        {title}
      </div>

      <div>
        <Label className="text-zinc-400 text-xs">提供商</Label>
        <Select
          value={config.provider}
          onValueChange={(v) => onChange({ ...config, provider: v, customBaseUrl: v === 'custom' ? config.customBaseUrl : (providerOptions.find(p => p.value === v)?.baseUrl || '') })}
        >
          <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1 w-full text-sm h-8">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-zinc-900 border-zinc-800">
            {providerOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value} className="text-white">
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {config.provider === 'custom' && (
        <div>
          <Label className="text-zinc-400 text-xs">Base URL</Label>
          <Input
            value={config.customBaseUrl}
            onChange={(e) => onChange({ ...config, customBaseUrl: e.target.value })}
            placeholder="https://api.example.com/v1"
            className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm h-8"
          />
        </div>
      )}

      <div>
        <Label className="text-zinc-400 text-xs">API Key</Label>
        <Input
          type="password"
          value={config.apiKey}
          onChange={(e) => onChange({ ...config, apiKey: e.target.value })}
          placeholder="sk-..."
          className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm h-8"
        />
      </div>

      <div>
        <Label className="text-zinc-400 text-xs">模型名称</Label>
        <Input
          value={config.model}
          onChange={(e) => onChange({ ...config, model: e.target.value })}
          placeholder="例如：glm-4-flash"
          className="bg-zinc-800 border-zinc-700 text-white mt-1 text-sm h-8"
        />
      </div>
    </div>
  );
}

function MessageBubble({
  msg,
  onCopy,
  onRegenerate,
  onFollowUp,
  isLast,
  isLoading,
}: {
  msg: ChatMessage;
  onCopy: (content: string) => void;
  onRegenerate: () => void;
  onFollowUp: (content: string) => void;
  isLast: boolean;
  isLoading: boolean;
}) {
  const [showActions, setShowActions] = useState(false);
  const isUser = msg.role === 'user';
  const isAssistant = msg.role === 'assistant';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {isAssistant && (
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
          <Bot className="h-4 w-4 text-white" />
        </div>
      )}
      <div className="max-w-[80%] md:max-w-[70%] group relative">
        <div className={`rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-emerald-600/20 text-emerald-50 border border-emerald-500/20'
            : 'bg-zinc-800 text-zinc-200 border border-zinc-700'
        }`}>
          {isAssistant ? (
            <div className="text-sm leading-relaxed prose-sm-container">
              <MarkdownRenderer content={msg.content} />
            </div>
          ) : (
            <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>
          )}
          <p className={`text-[10px] mt-1.5 ${isUser ? 'text-emerald-400/50' : 'text-zinc-600'}`}>
            {new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
          </p>
        </div>

        {/* Message Actions */}
        <AnimatePresence>
          {showActions && !isLoading && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              className={`flex items-center gap-0.5 mt-1 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              <button
                onClick={() => onCopy(msg.content)}
                className="p-1 rounded hover:bg-zinc-700/50 text-zinc-500 hover:text-zinc-300 transition-colors"
                title="复制消息"
              >
                <Copy className="h-3 w-3" />
              </button>
              {isAssistant && (
                <button
                  onClick={onRegenerate}
                  className="p-1 rounded hover:bg-zinc-700/50 text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="重新生成"
                >
                  <RefreshCw className="h-3 w-3" />
                </button>
              )}
              {isAssistant && isLast && (
                <button
                  onClick={() => onFollowUp(msg.content)}
                  className="p-1 rounded hover:bg-zinc-700/50 text-zinc-500 hover:text-zinc-300 transition-colors"
                  title="追问"
                >
                  <MessageCircle className="h-3 w-3" />
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-lg bg-emerald-600/20 flex items-center justify-center shrink-0 mt-0.5">
          <User className="h-4 w-4 text-emerald-400" />
        </div>
      )}
    </motion.div>
  );
}

// ============ Main Page ============

export default function AdminAIAssistantPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Settings state
  const [settings, setSettings] = useState<AISettings>(defaultSettings);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsTab, setSettingsTab] = useState('general');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);

  // UI state
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(true);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Conversation history state
  const [conversations, setConversations] = useState<AIConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [showNewCategory, setShowNewCategory] = useState(false);

  // Follow-up quote
  const [followUpQuote, setFollowUpQuote] = useState<string | null>(null);

  // Main mode: chat / image generation / vision understanding
  const [mainMode, setMainMode] = useState<MainMode>('chat');

  // Image generation state
  const [imagePrompt, setImagePrompt] = useState('');
  const [imageSize, setImageSize] = useState<string>('1024x1024');
  const [imageCount, setImageCount] = useState(1);
  const [imageLoading, setImageLoading] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);

  // Vision understanding state
  const [visionImage, setVisionImage] = useState<string | null>(null);
  const [visionPrompt, setVisionPrompt] = useState('');
  const [visionLoading, setVisionLoading] = useState(false);
  const [visionResult, setVisionResult] = useState('');

  // ============ Fetch Settings ============
  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/chat');
      if (res.ok) {
        const data = await res.json();
        if (data && Object.keys(data).length > 0) {
          setSettings({
            ...defaultSettings,
            ...data,
            modelConfigs: {
              ...defaultSettings.modelConfigs,
              ...(data.modelConfigs || {}),
              text: { ...defaultModelConfig, ...(data.modelConfigs?.text || {}) },
              image: { ...defaultModelConfig, ...(data.modelConfigs?.image || {}) },
              vision: { ...defaultModelConfig, ...(data.modelConfigs?.vision || {}) },
              speech: { ...defaultModelConfig, ...(data.modelConfigs?.speech || {}) },
            },
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch AI settings:', err);
    }
  }, []);

  // ============ Fetch Conversations ============
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/ai/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  }, []);

  // ============ Effects ============
  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/admin/login');
    }
  }, [status, router]);

  useEffect(() => {
    if (status === 'authenticated') {
      fetchSettings();
      fetchConversations();
    }
  }, [status, fetchSettings, fetchConversations]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ============ Save Settings ============
  const saveSettings = async () => {
    setSettingsLoading(true);
    try {
      const res = await fetch('/api/ai/chat', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        toast.success('AI 设置已保存');
      } else {
        toast.error('保存失败');
      }
    } catch {
      toast.error('保存失败');
    } finally {
      setSettingsLoading(false);
    }
  };

  // ============ Save Conversation ============
  const saveConversation = useCallback(async (
    msgs: ChatMessage[],
    convId: string | null,
    category: string = 'default'
  ) => {
    if (msgs.length === 0) return null;
    try {
      const title = msgs[0]?.content.slice(0, 50) || '新对话';
      if (convId) {
        // Update existing
        const res = await fetch('/api/ai/conversations', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: convId, messages: msgs, title }),
        });
        if (res.ok) {
          const updated = await res.json();
          setConversations(prev => prev.map(c => c.id === convId ? updated : c));
          return convId;
        }
      } else {
        // Create new
        const res = await fetch('/api/ai/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title, category, messages: msgs }),
        });
        if (res.ok) {
          const created = await res.json();
          setActiveConversationId(created.id);
          setConversations(prev => [created, ...prev]);
          return created.id;
        }
      }
    } catch (err) {
      console.error('Failed to save conversation:', err);
    }
    return convId;
  }, []);

  // ============ Send Message ============
  const sendMessage = async () => {
    if (!inputMessage.trim() || chatLoading) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: inputMessage.trim(),
      timestamp: new Date().toISOString(),
    };

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setInputMessage('');
    setChatLoading(true);
    setFollowUpQuote(null);

    // Create abort controller
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // Build messages array for API
      const apiMessages = settings.multiTurn
        ? newMessages.map(m => ({ role: m.role, content: m.content }))
        : [{ role: 'user' as const, content: userMsg.content }];

      if (settings.stream) {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, settings }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({ error: '请求失败' }));
          throw new Error(errorData.error || '请求失败');
        }

        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let assistantContent = '';

        const assistantMsg: ChatMessage = {
          role: 'assistant',
          content: '',
          timestamp: new Date().toISOString(),
        };

        const messagesWithAssistant = [...newMessages, assistantMsg];
        setMessages(messagesWithAssistant);

        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') break;

                try {
                  const parsed = JSON.parse(data);
                  let content = '';
                  if (parsed.choices?.[0]?.delta?.content) {
                    content = parsed.choices[0].delta.content;
                  } else if (parsed.choices?.[0]?.message?.content) {
                    content = parsed.choices[0].message.content;
                  } else if (parsed.content) {
                    content = parsed.content;
                  } else if (typeof parsed === 'string') {
                    content = parsed;
                  }

                  if (content) {
                    assistantContent += content;
                    setMessages(prev => {
                      const updated = [...prev];
                      updated[updated.length - 1] = {
                        ...assistantMsg,
                        content: assistantContent,
                      };
                      return updated;
                    });
                  }
                } catch {
                  // Skip non-JSON lines
                }
              }
            }
          }
        }

        // Save conversation after completion
        const finalMessages = [...newMessages, { role: 'assistant' as const, content: assistantContent, timestamp: new Date().toISOString() }];
        saveConversation(finalMessages, activeConversationId);
      } else {
        const res = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: apiMessages, settings: { ...settings, stream: false } }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const errorData = await res.json().catch(() => ({ error: '请求失败' }));
          throw new Error(errorData.error || '请求失败');
        }

        const data = await res.json();
        let content = '';
        if (data.choices?.[0]?.message?.content) {
          content = data.choices[0].message.content;
        } else if (data.content) {
          content = data.content;
        } else if (typeof data === 'string') {
          content = data;
        } else {
          content = JSON.stringify(data);
        }

        const finalMessages = [...newMessages, { role: 'assistant' as const, content, timestamp: new Date().toISOString() }];
        setMessages(finalMessages);
        saveConversation(finalMessages, activeConversationId);
      }
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        // User cancelled - save what we have
        toast.info('已停止生成');
        if (messages.length > 0) {
          saveConversation(messages, activeConversationId);
        }
      } else {
        const errMsg = error instanceof Error ? error.message : '未知错误';
        const errorMsgs = [...newMessages, {
          role: 'assistant' as const,
          content: `❌ 请求失败：${errMsg}`,
          timestamp: new Date().toISOString(),
        }];
        setMessages(errorMsgs);
      }
    } finally {
      setChatLoading(false);
      abortControllerRef.current = null;
    }
  };

  // ============ Stop Generation ============
  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // ============ Regenerate Last Response ============
  const regenerateLastResponse = async () => {
    // Find the last assistant message and remove it, then resend
    const lastAssistantIdx = messages.findLastIndex(m => m.role === 'assistant');
    if (lastAssistantIdx === -1) return;

    const trimmedMessages = messages.slice(0, lastAssistantIdx);
    setMessages(trimmedMessages);

    // Resend using the last user message
    const lastUserMsg = [...trimmedMessages].reverse().find(m => m.role === 'user');
    if (!lastUserMsg) return;

    setChatLoading(true);
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const apiMessages = settings.multiTurn
        ? trimmedMessages.map(m => ({ role: m.role, content: m.content }))
        : [{ role: 'user' as const, content: lastUserMsg.content }];

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: apiMessages, settings }),
        signal: controller.signal,
      });

      if (!res.ok) {
        throw new Error('请求失败');
      }

      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: '',
        timestamp: new Date().toISOString(),
      };
      setMessages([...trimmedMessages, assistantMsg]);

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split('\n');
          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') break;
              try {
                const parsed = JSON.parse(data);
                let content = '';
                if (parsed.choices?.[0]?.delta?.content) content = parsed.choices[0].delta.content;
                else if (parsed.choices?.[0]?.message?.content) content = parsed.choices[0].message.content;
                else if (parsed.content) content = parsed.content;
                if (content) {
                  assistantContent += content;
                  setMessages(prev => {
                    const updated = [...prev];
                    updated[updated.length - 1] = { ...assistantMsg, content: assistantContent };
                    return updated;
                  });
                }
              } catch { /* skip */ }
            }
          }
        }
      }

      const finalMessages = [...trimmedMessages, { role: 'assistant' as const, content: assistantContent, timestamp: new Date().toISOString() }];
      saveConversation(finalMessages, activeConversationId);
    } catch (error: unknown) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        toast.info('已停止生成');
      } else {
        toast.error('重新生成失败');
      }
    } finally {
      setChatLoading(false);
      abortControllerRef.current = null;
    }
  };

  // ============ Follow-up ============
  const handleFollowUp = (quote: string) => {
    setFollowUpQuote(quote);
    inputRef.current?.focus();
  };

  // ============ Copy Message ============
  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content).then(() => {
      toast.success('已复制到剪贴板');
    });
  };

  // ============ Image Generation ============
  const generateImages = async () => {
    const prompt = imagePrompt.trim();
    if (!prompt || imageLoading) return;

    setImageLoading(true);
    try {
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt, size: imageSize, n: imageCount }),
      });
      const data = await res.json().catch(() => ({ error: '请求失败' }));
      if (!res.ok || !data.success) {
        throw new Error(data.error || '图像生成失败');
      }
      const now = new Date().toISOString();
      const newImages: GeneratedImage[] = (data.images || []).map(
        (img: { url: string; prompt?: string; size?: string }) => ({
          url: img.url,
          prompt: img.prompt || prompt,
          size: img.size || imageSize,
          createdAt: now,
        })
      );
      setGeneratedImages(prev => [...newImages, ...prev]);
      toast.success(`已生成 ${newImages.length} 张图片`);
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '图像生成失败');
    } finally {
      setImageLoading(false);
    }
  };

  const downloadImage = (url: string) => {
    const a = document.createElement('a');
    a.href = url;
    a.download = url.split('/').pop() || 'ai-image.png';
    a.click();
  };

  /** Copy image URL usable in articles (absolute URL + Markdown) */
  const copyImageUrl = (url: string, asMarkdown: boolean) => {
    const absolute = url.startsWith('http') ? url : `${window.location.origin}${url}`;
    navigator.clipboard.writeText(asMarkdown ? `![AI生成图片](${absolute})` : absolute).then(() => {
      toast.success(asMarkdown ? '已复制图片 Markdown，可直接粘贴到文章中' : '已复制图片链接');
    });
  };

  // ============ Vision Understanding ============
  const handleVisionFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('请选择图片文件');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('图片大小不能超过 10MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setVisionImage(reader.result as string);
      setVisionResult('');
    };
    reader.readAsDataURL(file);
  };

  const understandImage = async () => {
    if (!visionImage || visionLoading) return;
    setVisionLoading(true);
    try {
      const res = await fetch('/api/ai/image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'understand', image: visionImage, prompt: visionPrompt.trim() }),
      });
      const data = await res.json().catch(() => ({ error: '请求失败' }));
      if (!res.ok || !data.success) {
        throw new Error(data.error || '图像理解失败');
      }
      setVisionResult(data.description || '');
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : '图像理解失败');
    } finally {
      setVisionLoading(false);
    }
  };

  // ============ Export Chat ============
  const exportMarkdown = () => {
    if (messages.length === 0) return;
    let md = `# ${activeConversationId ? conversations.find(c => c.id === activeConversationId)?.title || 'AI 对话' : 'AI 对话'}\n\n`;
    md += `> 导出时间：${new Date().toLocaleString('zh-CN')}\n\n---\n\n`;
    for (const msg of messages) {
      const time = new Date(msg.timestamp).toLocaleString('zh-CN');
      const roleLabel = msg.role === 'user' ? '用户' : settings.name;
      md += `## ${roleLabel} (${time})\n\n${msg.content}\n\n---\n\n`;
    }
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-chat-${Date.now()}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('已导出为 Markdown');
  };

  const exportHTML = () => {
    if (messages.length === 0) return;
    let html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><title>AI 对话导出</title><style>body{font-family:system-ui,-apple-system,sans-serif;max-width:800px;margin:0 auto;padding:20px;background:#111;color:#e4e4e7}h1{color:#a78bfa}.message{margin:16px 0;padding:12px 16px;border-radius:12px}.user{background:rgba(16,185,129,.15);border:1px solid rgba(16,185,129,.2);margin-left:40px}.assistant{background:#27272a;border:1px solid #3f3f46;margin-right:40px}.role{font-size:12px;font-weight:700;margin-bottom:4px}.user .role{color:#34d399}.assistant .role{color:#a78bfa}.content{white-space:pre-wrap;line-height:1.6}.time{font-size:11px;color:#52525b;margin-top:8px}code{background:#1e1e1e;padding:2px 6px;border-radius:4px;font-size:14px}pre{background:#1e1e1e;padding:12px;border-radius:8px;overflow-x:auto}pre code{background:none;padding:0}</style></head><body><h1>AI 对话导出</h1><p style="color:#71717a">导出时间：${new Date().toLocaleString('zh-CN')}</p><hr>`;
    for (const msg of messages) {
      const time = new Date(msg.timestamp).toLocaleString('zh-CN');
      const isUser = msg.role === 'user';
      html += `<div class="message ${isUser ? 'user' : 'assistant'}"><div class="role">${isUser ? '👤 用户' : '🤖 ' + settings.name}</div><div class="content">${msg.content.replace(/</g, '&lt;').replace(/>/g, '&gt;')}</div><div class="time">${time}</div></div>`;
    }
    html += '</body></html>';
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ai-chat-${Date.now()}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('已导出为 HTML');
  };

  // ============ Clear Chat ============
  const clearChat = () => {
    setMessages([]);
    setActiveConversationId(null);
    setFollowUpQuote(null);
  };

  // ============ Load Conversation ============
  const loadConversation = (conv: AIConversation) => {
    setMessages(conv.messages);
    setActiveConversationId(conv.id);
    setFollowUpQuote(null);
  };

  // ============ Delete Conversation ============
  const deleteConversation = async (id: string) => {
    try {
      await fetch(`/api/ai/conversations?id=${id}`, { method: 'DELETE' });
      setConversations(prev => prev.filter(c => c.id !== id));
      if (activeConversationId === id) {
        clearChat();
      }
      toast.success('对话已删除');
    } catch {
      toast.error('删除失败');
    }
  };

  // ============ Delete Category ============
  const deleteCategory = async (category: string) => {
    try {
      await fetch(`/api/ai/conversations?category=${category}`, { method: 'DELETE' });
      setConversations(prev => prev.filter(c => c.category !== category));
      if (conversations.find(c => c.category === category && c.id === activeConversationId)) {
        clearChat();
      }
      toast.success('分类已删除');
    } catch {
      toast.error('删除失败');
    }
  };

  // ============ New Chat ============
  const newChat = () => {
    setMessages([]);
    setActiveConversationId(null);
    setFollowUpQuote(null);
  };

  // ============ Group conversations by category ============
  const groupedConversations = conversations.reduce<Record<string, AIConversation[]>>((acc, conv) => {
    const cat = conv.category || 'default';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(conv);
    return acc;
  }, {});

  const categoryLabels: Record<string, string> = {
    default: '💬 默认',
  };

  const filteredConversations = historySearch
    ? conversations.filter(c =>
        c.title.toLowerCase().includes(historySearch.toLowerCase()) ||
        c.messages.some(m => m.content.toLowerCase().includes(historySearch.toLowerCase()))
      )
    : null;

  // ============ Render ============
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!session) return null;

  return (
    <AdminLayoutInner activeItem="ai-assistant">
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">AI 助手</h1>
              <p className="text-zinc-400 text-sm hidden sm:block">多模型智能对话 · 图像生成 · 图像理解 · Markdown渲染</p>
            </div>
            {/* Mode Switcher: 对话 / 图像生成 / 图像理解 */}
            <div className="hidden md:flex items-center gap-1 p-1 ml-2 rounded-lg bg-zinc-800/60 border border-zinc-700/50">
              {([
                { key: 'chat' as const, icon: MessageSquare, label: '对话' },
                { key: 'image' as const, icon: ImageIcon, label: '图像生成' },
                { key: 'vision' as const, icon: Eye, label: '图像理解' },
              ]).map(({ key, icon: ModeIcon, label }) => (
                <button
                  key={key}
                  onClick={() => setMainMode(key)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    mainMode === key
                      ? 'bg-emerald-600/20 text-emerald-400'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700/50'
                  }`}
                >
                  <ModeIcon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            {/* Mobile mode switcher */}
            <div className="flex md:hidden items-center gap-1">
              <Select value={mainMode} onValueChange={(v) => setMainMode(v as MainMode)}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-8 w-28 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-800">
                  <SelectItem value="chat" className="text-white">对话</SelectItem>
                  <SelectItem value="image" className="text-white">图像生成</SelectItem>
                  <SelectItem value="vision" className="text-white">图像理解</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Toggle History (chat mode only) */}
            {mainMode === 'chat' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowHistory(!showHistory)}
                className="text-zinc-400 hover:text-emerald-400 gap-1.5"
              >
                <MessageSquare className="h-4 w-4" />
                <span className="hidden sm:inline">历史</span>
              </Button>
            )}
            {/* Settings */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowSettings(!showSettings)}
              className="text-zinc-400 hover:text-emerald-400 gap-1.5"
            >
              <Settings className="h-4 w-4" />
              <span className="hidden sm:inline">设置</span>
            </Button>
            {/* Export */}
            {mainMode === 'chat' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={exportMarkdown}
                disabled={messages.length === 0}
                className="text-zinc-400 hover:text-emerald-400 gap-1.5"
                title="导出 Markdown"
              >
                <Download className="h-4 w-4" />
              </Button>
            )}
            {/* New Chat */}
            {mainMode === 'chat' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={newChat}
                className="text-zinc-400 hover:text-emerald-400 gap-1.5"
              >
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">新对话</span>
              </Button>
            )}
            {/* Clear */}
            {mainMode === 'chat' && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearChat}
                className="text-zinc-400 hover:text-red-400 gap-1.5"
                disabled={messages.length === 0}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-3.75rem)]">
        {/* ============ History Sidebar (chat mode only) ============ */}
        {mainMode === 'chat' && (
        <div className={`${showHistory ? 'translate-x-0' : '-translate-x-full'} fixed lg:relative z-20 lg:z-auto w-72 lg:w-72 h-[calc(100vh-3.75rem)] bg-zinc-900 border-r border-zinc-800 transition-transform duration-300 overflow-hidden flex flex-col shrink-0`}>
          {/* History Header */}
          <div className="p-3 border-b border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-300">对话历史</h3>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowNewCategory(!showNewCategory)}
                  className="text-zinc-400 hover:text-emerald-400 h-7 w-7 p-0"
                  title="新建分类"
                >
                  <FolderPlus className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowHistory(false)}
                  className="text-zinc-400 hover:text-white h-7 w-7 p-0 lg:hidden"
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-500" />
              <Input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="搜索对话..."
                className="bg-zinc-800 border-zinc-700 text-white text-xs h-7 pl-7"
              />
            </div>
            {/* New Category Input */}
            {showNewCategory && (
              <div className="flex items-center gap-1.5">
                <Input
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  placeholder="分类名称"
                  className="bg-zinc-800 border-zinc-700 text-white text-xs h-7 flex-1"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newCategoryName.trim()) {
                      setShowNewCategory(false);
                      setNewCategoryName('');
                      toast.success(`分类"${newCategoryName}"已创建（在保存对话时可选）`);
                    }
                  }}
                />
                <Button
                  size="sm"
                  className="h-7 bg-emerald-600 hover:bg-emerald-700 text-white px-2"
                  onClick={() => {
                    if (newCategoryName.trim()) {
                      setShowNewCategory(false);
                      toast.success(`分类"${newCategoryName}"已创建（在保存对话时可选）`);
                      setNewCategoryName('');
                    }
                  }}
                >
                  <Check className="h-3 w-3" />
                </Button>
              </div>
            )}
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {filteredConversations ? (
              // Search results
              filteredConversations.length === 0 ? (
                <p className="text-xs text-zinc-500 text-center py-4">未找到匹配的对话</p>
              ) : (
                filteredConversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => loadConversation(conv)}
                    className={`w-full text-left p-2 rounded-lg text-xs transition-colors group ${
                      activeConversationId === conv.id
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="truncate font-medium">{conv.title}</span>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-red-400 transition-all"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                    <p className="text-[10px] text-zinc-600 mt-0.5">
                      {new Date(conv.updatedAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </button>
                ))
              )
            ) : (
              // Grouped by category
              Object.entries(groupedConversations).map(([category, convs]) => (
                <div key={category}>
                  <div className="flex items-center justify-between px-2 py-1.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-zinc-500">
                      <Folder className="h-3 w-3" />
                      {categoryLabels[category] || category}
                    </div>
                    {category !== 'default' && (
                      <button
                        onClick={() => deleteCategory(category)}
                        className="p-0.5 rounded text-zinc-600 hover:text-red-400 transition-colors"
                        title="删除分类"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-0.5 ml-1">
                    {convs.map((conv) => (
                      <button
                        key={conv.id}
                        onClick={() => loadConversation(conv)}
                        className={`w-full text-left p-2 rounded-lg text-xs transition-colors group ${
                          activeConversationId === conv.id
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="truncate font-medium">{conv.title}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); deleteConversation(conv.id); }}
                            className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:text-red-400 transition-all"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                        <p className="text-[10px] text-zinc-600 mt-0.5">
                          {new Date(conv.updatedAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          {' · '}{conv.messages.length}条消息
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
            {conversations.length === 0 && (
              <p className="text-xs text-zinc-500 text-center py-8">暂无对话历史</p>
            )}
          </div>
        </div>
        )}

        {/* History overlay for mobile */}
        {mainMode === 'chat' && showHistory && (
          <div
            className="fixed inset-0 bg-black/50 z-10 lg:hidden"
            onClick={() => setShowHistory(false)}
          />
        )}

        {/* ============ Chat Panel ============ */}
        {mainMode === 'chat' && (
        <div className="flex-1 flex flex-col min-w-0">
          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <div className="text-center max-w-md">
                  <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500/10 to-indigo-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-4">
                    <Bot className="h-8 w-8 text-violet-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-zinc-300 mb-2">开始与 {settings.name} 对话</h3>
                  <p className="text-zinc-500 text-sm mb-4">配置模型参数后，输入消息开始智能对话</p>
                  <div className="flex flex-wrap gap-2 justify-center">
                    {['介绍一下你自己', '帮我写一篇关于AI的文章', '解释什么是大语言模型', '用Python写一个快速排序'].map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => setInputMessage(suggestion)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-400 text-xs hover:text-white hover:border-zinc-600 transition-colors"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <AnimatePresence>
                {messages.map((msg, idx) => (
                  <MessageBubble
                    key={idx}
                    msg={msg}
                    onCopy={copyMessage}
                    onRegenerate={regenerateLastResponse}
                    onFollowUp={handleFollowUp}
                    isLast={idx === messages.length - 1}
                    isLoading={chatLoading}
                  />
                ))}
              </AnimatePresence>
            )}

            {/* Loading indicator (when waiting for first stream chunk) */}
            {chatLoading && messages.length > 0 && messages[messages.length - 1]?.role !== 'assistant' && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shrink-0">
                  <Bot className="h-4 w-4 text-white" />
                </div>
                <div className="bg-zinc-800 border border-zinc-700 rounded-2xl px-4 py-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-violet-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}

            {/* Streaming indicator */}
            {chatLoading && messages.length > 0 && messages[messages.length - 1]?.role === 'assistant' && messages[messages.length - 1]?.content && (
              <div className="flex items-center gap-1 text-xs text-violet-400/60 pl-11">
                <div className="w-1 h-1 bg-violet-400 rounded-full animate-pulse" />
                生成中...
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Follow-up Quote */}
          {followUpQuote && (
            <div className="px-4 md:px-6 py-2 border-t border-zinc-800 bg-zinc-900/50">
              <div className="flex items-start gap-2 max-w-3xl mx-auto">
                <MessageCircle className="h-4 w-4 text-violet-400 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] text-violet-400 mb-0.5">追问引用</p>
                  <p className="text-xs text-zinc-400 line-clamp-2">{followUpQuote}</p>
                </div>
                <button
                  onClick={() => setFollowUpQuote(null)}
                  className="text-zinc-500 hover:text-zinc-300 shrink-0"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Input Area */}
          <div className="border-t border-zinc-800 bg-zinc-900/80 backdrop-blur-xl p-3 md:p-4">
            <div className="flex items-end gap-2 max-w-3xl mx-auto">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      if (chatLoading) {
                        stopGeneration();
                      } else {
                        sendMessage();
                      }
                    }
                  }}
                  placeholder={chatLoading ? '按 Enter 停止生成...' : `输入消息与 ${settings.name} 对话...`}
                  rows={1}
                  className="w-full bg-zinc-800 border border-zinc-700 text-white rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/20 placeholder:text-zinc-500 min-h-[42px] max-h-32"
                  style={{ height: 'auto' }}
                  onInput={(e) => {
                    const target = e.target as HTMLTextAreaElement;
                    target.style.height = 'auto';
                    target.style.height = Math.min(target.scrollHeight, 128) + 'px';
                  }}
                />
              </div>
              {chatLoading ? (
                <Button
                  onClick={stopGeneration}
                  className="bg-red-600 hover:bg-red-700 text-white h-[42px] w-[42px] p-0 rounded-xl shrink-0"
                  title="停止生成"
                >
                  <Square className="h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={sendMessage}
                  disabled={!inputMessage.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-[42px] w-[42px] p-0 rounded-xl shrink-0"
                >
                  <Send className="h-4 w-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center justify-between mt-1.5 max-w-3xl mx-auto">
              <p className="text-[10px] text-zinc-600">
                Enter 发送 · Shift+Enter 换行 · 支持Markdown
              </p>
              <div className="flex items-center gap-2">
                {messages.length > 0 && (
                  <button
                    onClick={exportMarkdown}
                    className="text-[10px] text-zinc-600 hover:text-zinc-400 flex items-center gap-1 transition-colors"
                  >
                    <Download className="h-3 w-3" /> MD
                  </button>
                )}
                {messages.length > 0 && (
                  <button
                    onClick={exportHTML}
                    className="text-[10px] text-zinc-600 hover:text-zinc-400 flex items-center gap-1 transition-colors"
                  >
                    <Download className="h-3 w-3" /> HTML
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
        )}

        {/* ============ Image Generation Panel ============ */}
        {mainMode === 'image' && (
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <div className="max-w-4xl mx-auto space-y-5">
                {/* Generator */}
                <div className="p-4 md:p-5 rounded-xl bg-zinc-800/40 border border-zinc-700/50 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                    <Wand2 className="h-4 w-4 text-emerald-400" />
                    图像生成
                    <span className="ml-auto text-[10px] font-normal text-zinc-500">
                      模型：{settings.modelConfigs.image.model || '未配置（请在"设置 → 模型配置"中配置图像模型）'}
                    </span>
                  </div>
                  <Textarea
                    value={imagePrompt}
                    onChange={(e) => setImagePrompt(e.target.value)}
                    placeholder="描述你想生成的图片，例如：一只在月光下的小猫，水彩画风格"
                    rows={3}
                    className="bg-zinc-800 border-zinc-700 text-white text-sm"
                  />
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Label className="text-zinc-400 text-xs">尺寸</Label>
                      <Select value={imageSize} onValueChange={setImageSize}>
                        <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-8 w-40 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-900 border-zinc-800">
                          {imageSizeOptions.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value} className="text-white">
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center gap-2">
                      <Label className="text-zinc-400 text-xs">数量</Label>
                      <Select value={String(imageCount)} onValueChange={(v) => setImageCount(parseInt(v, 10))}>
                        <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white h-8 w-20 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-zinc-900 border-zinc-800">
                          {[1, 2, 3, 4].map((num) => (
                            <SelectItem key={num} value={String(num)} className="text-white">
                              {num} 张
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Button
                      onClick={generateImages}
                      disabled={!imagePrompt.trim() || imageLoading}
                      className="ml-auto bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                    >
                      {imageLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                      {imageLoading ? '生成中...' : '生成图片'}
                    </Button>
                  </div>
                </div>

                {/* Loading placeholders */}
                {imageLoading && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: imageCount }).map((_, i) => (
                      <div
                        key={i}
                        className="aspect-square rounded-xl bg-zinc-800/60 border border-zinc-700/50 animate-pulse flex items-center justify-center"
                      >
                        <Loader2 className="h-6 w-6 text-zinc-600 animate-spin" />
                      </div>
                    ))}
                  </div>
                )}

                {/* Gallery */}
                {generatedImages.length > 0 ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-zinc-300">生成结果（{generatedImages.length}）</h3>
                      <button
                        onClick={() => setGeneratedImages([])}
                        className="text-xs text-zinc-500 hover:text-red-400 flex items-center gap-1 transition-colors"
                      >
                        <Trash2 className="h-3 w-3" /> 清空
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {generatedImages.map((img) => (
                        <div key={img.url} className="rounded-xl bg-zinc-800/60 border border-zinc-700/50 overflow-hidden">
                          <div className="aspect-square bg-zinc-900 overflow-hidden">
                            <img src={img.url} alt={img.prompt} className="w-full h-full object-cover" />
                          </div>
                          <div className="p-3 space-y-2">
                            <p className="text-xs text-zinc-400 line-clamp-2" title={img.prompt}>{img.prompt}</p>
                            <div className="flex items-center gap-1.5 text-[10px] text-zinc-600">
                              <span>{img.size}</span>
                              <span>·</span>
                              <span>{new Date(img.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyImageUrl(img.url, true)}
                                className="h-7 px-2 text-xs text-zinc-400 hover:text-emerald-400 gap-1"
                                title="复制 Markdown，可直接粘贴到文章中"
                              >
                                <Copy className="h-3 w-3" /> 插入文章
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => copyImageUrl(img.url, false)}
                                className="h-7 px-2 text-xs text-zinc-400 hover:text-zinc-200 gap-1"
                                title="复制图片链接"
                              >
                                <Link className="h-3 w-3" /> 链接
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => downloadImage(img.url)}
                                className="h-7 px-2 ml-auto text-xs text-zinc-400 hover:text-zinc-200 gap-1"
                                title="下载图片"
                              >
                                <Download className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : !imageLoading && (
                  <div className="text-center py-12">
                    <div className="w-14 h-14 rounded-2xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center mx-auto mb-3">
                      <ImageIcon className="h-7 w-7 text-violet-400" />
                    </div>
                    <p className="text-sm text-zinc-400">输入提示词，开始生成图片</p>
                    <p className="text-xs text-zinc-600 mt-1">生成的图片会保存到媒体库 uploads/ai/ 目录，可一键插入文章</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============ Vision Understanding Panel ============ */}
        {mainMode === 'vision' && (
          <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <div className="max-w-3xl mx-auto space-y-5">
                <div className="p-4 md:p-5 rounded-xl bg-zinc-800/40 border border-zinc-700/50 space-y-4">
                  <div className="flex items-center gap-2 text-sm font-medium text-zinc-200">
                    <Eye className="h-4 w-4 text-emerald-400" />
                    图像理解
                    <span className="ml-auto text-[10px] font-normal text-zinc-500">
                      模型：{settings.modelConfigs.vision.model || '未配置（请在"设置 → 模型配置"中配置视觉模型）'}
                    </span>
                  </div>

                  {/* Upload area */}
                  <label className="cursor-pointer block">
                    <input type="file" accept="image/*" onChange={handleVisionFileChange} className="hidden" />
                    {visionImage ? (
                      <div className="relative rounded-lg overflow-hidden border border-zinc-700 bg-zinc-900 flex items-center justify-center">
                        <img src={visionImage} alt="待分析图片" className="max-h-64 object-contain" />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            setVisionImage(null);
                            setVisionResult('');
                          }}
                          className="absolute top-2 right-2 p-1 rounded-full bg-black/60 hover:bg-black/80 text-zinc-300 transition-colors"
                          title="移除图片"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="rounded-lg border-2 border-dashed border-zinc-700 hover:border-emerald-500/50 transition-colors p-8 text-center">
                        <Upload className="h-8 w-8 text-zinc-600 mx-auto mb-2" />
                        <p className="text-sm text-zinc-400">点击上传图片</p>
                        <p className="text-[10px] text-zinc-600 mt-1">支持 JPG/PNG/WebP，最大 10MB</p>
                      </div>
                    )}
                  </label>

                  <Textarea
                    value={visionPrompt}
                    onChange={(e) => setVisionPrompt(e.target.value)}
                    placeholder="想了解这张图片的什么？（留空则自动生成完整描述）"
                    rows={2}
                    className="bg-zinc-800 border-zinc-700 text-white text-sm"
                  />

                  <Button
                    onClick={understandImage}
                    disabled={!visionImage || visionLoading}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
                  >
                    {visionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Eye className="h-4 w-4" />}
                    {visionLoading ? '分析中...' : '开始分析'}
                  </Button>
                </div>

                {/* Vision result */}
                {visionResult && (
                  <div className="p-4 rounded-xl bg-zinc-800/60 border border-zinc-700/50">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-zinc-300">分析结果</h3>
                      <button
                        onClick={() => copyMessage(visionResult)}
                        className="text-xs text-zinc-500 hover:text-emerald-400 flex items-center gap-1 transition-colors"
                      >
                        <Copy className="h-3 w-3" /> 复制
                      </button>
                    </div>
                    <div className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{visionResult}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ============ Settings Panel ============ */}
        <div className={`${showSettings ? 'translate-x-0' : 'translate-x-full'} fixed lg:relative right-0 z-20 lg:z-auto w-80 lg:w-80 xl:w-96 h-[calc(100vh-3.75rem)] bg-zinc-900 border-l border-zinc-800 transition-transform duration-300 overflow-y-auto shrink-0`}>
          <div className="p-4 md:p-5 space-y-4">
            {/* Settings Header */}
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-300">AI 设置</h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings(false)}
                className="text-zinc-400 h-7 w-7 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Settings Tabs */}
            <Tabs value={settingsTab} onValueChange={setSettingsTab}>
              <TabsList className="bg-zinc-800 border-zinc-700 w-full">
                <TabsTrigger value="general" className="text-xs flex-1">通用</TabsTrigger>
                <TabsTrigger value="models" className="text-xs flex-1">模型配置</TabsTrigger>
              </TabsList>

              {/* General Tab */}
              <TabsContent value="general" className="space-y-4 mt-4">
                {/* AI Name */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Bot className="h-3.5 w-3.5" />
                    AI 名称
                  </Label>
                  <Input
                    value={settings.name}
                    onChange={(e) => setSettings({ ...settings, name: e.target.value })}
                    placeholder="AI助手"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm h-9"
                  />
                </div>

                {/* Provider */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Globe className="h-3.5 w-3.5" />
                    默认提供商
                  </Label>
                  <Select value={settings.provider} onValueChange={(v) => {
                    const baseUrl = providerOptions.find(p => p.value === v)?.baseUrl || '';
                    setSettings({ ...settings, provider: v, customBaseUrl: baseUrl });
                  }}>
                    <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5 w-full text-sm h-9">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-900 border-zinc-800">
                      {providerOptions.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value} className="text-white">
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Custom Base URL (for custom/openai-compatible) */}
                {settings.provider === 'custom' && (
                  <div>
                    <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                      <Link className="h-3.5 w-3.5" />
                      Base URL
                    </Label>
                    <Input
                      value={settings.customBaseUrl}
                      onChange={(e) => setSettings({ ...settings, customBaseUrl: e.target.value })}
                      placeholder="https://api.example.com/v1"
                      className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm h-9"
                    />
                    <p className="text-[10px] text-zinc-600 mt-1">支持任何OpenAI兼容API（如硅基流动/SiliconFlow）</p>
                  </div>
                )}

                {/* API Key */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Key className="h-3.5 w-3.5" />
                    默认 API Key
                  </Label>
                  <Input
                    type="password"
                    value={settings.apiKey}
                    onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })}
                    placeholder="sk-..."
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm h-9"
                  />
                  <p className="text-[10px] text-zinc-600 mt-1">密钥将安全存储在服务器端</p>
                </div>

                {/* Model */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Zap className="h-3.5 w-3.5" />
                    默认模型名称
                  </Label>
                  <Input
                    value={settings.model}
                    onChange={(e) => setSettings({ ...settings, model: e.target.value })}
                    placeholder="例如：glm-4-flash"
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm h-9"
                  />
                </div>

                {/* System Prompt */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <MessageSquare className="h-3.5 w-3.5" />
                    系统提示词
                  </Label>
                  <Textarea
                    value={settings.systemPrompt}
                    onChange={(e) => setSettings({ ...settings, systemPrompt: e.target.value })}
                    placeholder="设定AI的角色和行为..."
                    rows={4}
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm"
                  />
                </div>

                {/* Temperature */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Thermometer className="h-3.5 w-3.5" />
                    Temperature: {settings.temperature.toFixed(1)}
                  </Label>
                  <Slider
                    value={[settings.temperature]}
                    onValueChange={([v]) => setSettings({ ...settings, temperature: v })}
                    min={0}
                    max={2}
                    step={0.1}
                    className="mt-2"
                  />
                  <div className="flex justify-between text-[10px] text-zinc-600 mt-1">
                    <span>精确 (0)</span>
                    <span>创造 (2)</span>
                  </div>
                </div>

                {/* Max Tokens */}
                <div>
                  <Label className="text-zinc-300 flex items-center gap-1.5 text-xs">
                    <Hash className="h-3.5 w-3.5" />
                    最大 Tokens
                  </Label>
                  <Input
                    type="number"
                    value={settings.maxTokens}
                    onChange={(e) => setSettings({ ...settings, maxTokens: parseInt(e.target.value) || 2048 })}
                    min={256}
                    max={128000}
                    className="bg-zinc-800 border-zinc-700 text-white mt-1.5 text-sm h-9"
                  />
                </div>

                {/* Toggles */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50">
                    <div>
                      <p className="text-sm text-zinc-300">流式输出</p>
                      <p className="text-[10px] text-zinc-500">实时逐字返回AI回复</p>
                    </div>
                    <Switch
                      checked={settings.stream}
                      onCheckedChange={(checked) => setSettings({ ...settings, stream: checked })}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-zinc-800/50">
                    <div>
                      <p className="text-sm text-zinc-300">多轮对话</p>
                      <p className="text-[10px] text-zinc-500">保留历史消息上下文</p>
                    </div>
                    <Switch
                      checked={settings.multiTurn}
                      onCheckedChange={(checked) => setSettings({ ...settings, multiTurn: checked })}
                      className="data-[state=checked]:bg-emerald-600"
                    />
                  </div>
                </div>
              </TabsContent>

              {/* Models Tab */}
              <TabsContent value="models" className="space-y-4 mt-4">
                <p className="text-xs text-zinc-500">
                  为不同用途配置独立模型。留空则使用默认配置。
                </p>

                <ModelConfigSection
                  title="文本模型（主对话）"
                  icon={MessageSquare}
                  config={settings.modelConfigs.text}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, text: config },
                  })}
                />

                <ModelConfigSection
                  title="图像模型（图像生成）"
                  icon={ImageIcon}
                  config={settings.modelConfigs.image}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, image: config },
                  })}
                />

                <ModelConfigSection
                  title="视觉模型（图像理解）"
                  icon={Eye}
                  config={settings.modelConfigs.vision}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, vision: config },
                  })}
                />

                <ModelConfigSection
                  title="语音模型（ASR/TTS）"
                  icon={Mic}
                  config={settings.modelConfigs.speech}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, speech: config },
                  })}
                />
              </TabsContent>
            </Tabs>

            {/* Save Button */}
            <Button
              onClick={saveSettings}
              disabled={settingsLoading}
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
            >
              {settingsLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              保存设置
            </Button>
          </div>
        </div>

        {/* Settings overlay */}
        {showSettings && (
          <div
            className="fixed inset-0 bg-black/50 z-10 lg:hidden"
            onClick={() => setShowSettings(false)}
          />
        )}
      </div>
    </AdminLayoutInner>
  );
}
