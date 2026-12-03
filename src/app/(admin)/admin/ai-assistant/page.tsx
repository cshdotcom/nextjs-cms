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
  Mic, Volume2, Image as ImageIcon, Link, X, Check,
  MessageCircle, Search,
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
  modelConfigs: {
    text: ModelConfig;
    vision: ModelConfig;
    asr: ModelConfig;
    tts: ModelConfig;
  };
}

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
    vision: { ...defaultModelConfig },
    asr: { ...defaultModelConfig },
    tts: { ...defaultModelConfig },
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
              vision: { ...defaultModelConfig, ...(data.modelConfigs?.vision || {}) },
              asr: { ...defaultModelConfig, ...(data.modelConfigs?.asr || {}) },
              tts: { ...defaultModelConfig, ...(data.modelConfigs?.tts || {}) },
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
              <p className="text-zinc-400 text-sm hidden sm:block">多模型智能对话 · 历史记录 · Markdown渲染</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Toggle History */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
              className="text-zinc-400 hover:text-emerald-400 gap-1.5"
            >
              <MessageSquare className="h-4 w-4" />
              <span className="hidden sm:inline">历史</span>
            </Button>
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
            {/* New Chat */}
            <Button
              variant="ghost"
              size="sm"
              onClick={newChat}
              className="text-zinc-400 hover:text-emerald-400 gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">新对话</span>
            </Button>
            {/* Clear */}
            <Button
              variant="ghost"
              size="sm"
              onClick={clearChat}
              className="text-zinc-400 hover:text-red-400 gap-1.5"
              disabled={messages.length === 0}
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="flex h-[calc(100vh-3.75rem)]">
        {/* ============ History Sidebar ============ */}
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

        {/* History overlay for mobile */}
        {showHistory && (
          <div
            className="fixed inset-0 bg-black/50 z-10 lg:hidden"
            onClick={() => setShowHistory(false)}
          />
        )}

        {/* ============ Chat Panel ============ */}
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
                  title="视觉模型（图像理解）"
                  icon={ImageIcon}
                  config={settings.modelConfigs.vision}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, vision: config },
                  })}
                />

                <ModelConfigSection
                  title="语音识别（ASR）"
                  icon={Mic}
                  config={settings.modelConfigs.asr}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, asr: config },
                  })}
                />

                <ModelConfigSection
                  title="语音合成（TTS）"
                  icon={Volume2}
                  config={settings.modelConfigs.tts}
                  onChange={(config) => setSettings({
                    ...settings,
                    modelConfigs: { ...settings.modelConfigs, tts: config },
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
