'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import { useCallback, useEffect, useState, useRef } from 'react';
import { defaultExtensions } from './editor-extensions';
import { SlashCommand } from './slash-command';
import { TiptapToolbar } from './tiptap-toolbar';
import { ImageUploadDialog } from './image-upload-dialog';
import { FileText, Code, Sparkles, X, Send, Loader2 } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

interface TiptapEditorProps {
  content: string;
  onChange: (content: string) => void;
  mode: 'rich' | 'markdown';
  onModeChange: (mode: 'rich' | 'markdown') => void;
  placeholder?: string;
}

export function TiptapEditor({
  content,
  onChange,
  mode,
  onModeChange,
  placeholder,
}: TiptapEditorProps) {
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const aiPanelRef = useRef<HTMLDivElement>(null);

  const editor = useEditor({
    extensions: [...defaultExtensions, SlashCommand],
    content: mode === 'rich' ? content : '',
    editorProps: {
      attributes: {
        class:
          'prose prose-invert prose-zinc max-w-none min-h-[500px] px-8 py-6 focus:outline-none',
      },
      handleDrop: (view, event, _slice, moved) => {
        if (!moved && event.dataTransfer?.files?.length) {
          const file = event.dataTransfer.files[0];
          if (file.type.startsWith('image/')) {
            event.preventDefault();
            handleImageFileUpload(file);
            return true;
          }
          // Handle video files
          if (file.type.startsWith('video/')) {
            event.preventDefault();
            handleVideoFileUpload(file);
            return true;
          }
          // Handle audio files
          if (file.type.startsWith('audio/')) {
            event.preventDefault();
            handleAudioFileUpload(file);
            return true;
          }
        }
        return false;
      },
      handlePaste: (view, event) => {
        const items = event.clipboardData?.items;
        if (items) {
          for (let i = 0; i < items.length; i++) {
            if (items[i].type.startsWith('image/')) {
              event.preventDefault();
              const file = items[i].getAsFile();
              if (file) handleImageFileUpload(file);
              return true;
            }
          }
        }
        return false;
      },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      onChange(html);
    },
    immediatelyRender: false,
  });

  // Listen for custom events
  useEffect(() => {
    const editorEl = editor?.view.dom;

    const openImageHandler = () => setImageDialogOpen(true);
    const openAIHandler = () => setShowAIPanel(true);

    editorEl?.addEventListener('openImageDialog', openImageHandler);
    editorEl?.addEventListener('openAIPanel', openAIHandler);

    return () => {
      editorEl?.removeEventListener('openImageDialog', openImageHandler);
      editorEl?.removeEventListener('openAIPanel', openAIHandler);
    };
  }, [editor]);

  // Sync content from outside
  const [lastContent, setLastContent] = useState(content);
  useEffect(() => {
    if (content !== lastContent && editor && mode === 'rich') {
      const currentEditorContent = editor.getHTML();
      if (content !== currentEditorContent) {
        editor.commands.setContent(content);
      }
      setLastContent(content);
    }
  }, [content, editor, mode, lastContent]);

  const handleImageFileUpload = useCallback(
    async (file: File) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('上传失败');
        const data = await res.json();
        editor?.chain().focus().setImage({ src: data.url, alt: file.name }).run();
      } catch (error: any) {
        console.error('Image upload error:', error);
      }
    },
    [editor]
  );

  const handleVideoFileUpload = useCallback(
    async (file: File) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('上传失败');
        const data = await res.json();
        editor?.chain().focus().insertVideo({ src: data.url }).run();
      } catch (error: any) {
        console.error('Video upload error:', error);
      }
    },
    [editor]
  );

  const handleAudioFileUpload = useCallback(
    async (file: File) => {
      try {
        const formData = new FormData();
        formData.append('file', file);
        const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
        if (!res.ok) throw new Error('上传失败');
        const data = await res.json();
        editor?.chain().focus().insertAudio({ src: data.url, title: file.name }).run();
      } catch (error: any) {
        console.error('Audio upload error:', error);
      }
    },
    [editor]
  );

  const handleImageInsert = useCallback(
    (attrs: { src: string; alt?: string; title?: string; width?: string; height?: string }) => {
      const imageAttrs: Record<string, string> = { src: attrs.src };
      if (attrs.alt) imageAttrs.alt = attrs.alt;
      if (attrs.title) imageAttrs.title = attrs.title;
      if (attrs.width) imageAttrs.width = attrs.width;
      if (attrs.height) imageAttrs.height = attrs.height;
      editor?.chain().focus().setImage(imageAttrs as any).run();
    },
    [editor]
  );

  // AI Chat handler
  const handleAISubmit = useCallback(async () => {
    if (!aiInput.trim()) return;
    const userMsg = aiInput.trim();
    setAiInput('');
    setAiMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setAiLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMsg, context: 'editor' }),
      });
      if (res.ok) {
        const data = await res.json();
        setAiMessages(prev => [...prev, { role: 'assistant', content: data.message || data.content || '无响应' }]);
      } else {
        setAiMessages(prev => [...prev, { role: 'assistant', content: 'AI请求失败，请稍后重试' }]);
      }
    } catch {
      setAiMessages(prev => [...prev, { role: 'assistant', content: '网络错误，请检查连接' }]);
    } finally {
      setAiLoading(false);
    }
  }, [aiInput]);

  // Insert AI response into editor
  const insertAIContent = useCallback((text: string) => {
    editor?.chain().focus().insertContent(text).run();
  }, [editor]);

  // Markdown mode
  if (mode === 'markdown') {
    return (
      <div className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900">
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-zinc-800 bg-zinc-900/80">
          <div className="flex items-center gap-2">
            <Tabs value={mode} onValueChange={(v) => onModeChange(v as 'rich' | 'markdown')}>
              <TabsList className="bg-zinc-800 border border-zinc-700 h-7">
                <TabsTrigger value="rich" className="gap-1 text-[10px] h-5 px-2">
                  <FileText className="h-3 w-3" />富文本
                </TabsTrigger>
                <TabsTrigger value="markdown" className="gap-1 text-[10px] h-5 px-2">
                  <Code className="h-3 w-3" />Markdown
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <span className="text-[10px] text-zinc-600">Markdown 模式</span>
        </div>
        <Textarea
          value={content || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder || '在此输入 Markdown 内容...'}
          rows={24}
          className="font-mono text-sm leading-relaxed bg-zinc-900 border-none text-white focus-visible:ring-0 rounded-none resize-y min-h-[500px]"
        />
      </div>
    );
  }

  // Rich text mode
  return (
    <div className="border border-zinc-800 rounded-lg overflow-hidden bg-zinc-900">
      {/* Toolbar */}
      <TiptapToolbar
        editor={editor}
        onOpenImageDialog={() => setImageDialogOpen(true)}
        onOpenAIPanel={() => setShowAIPanel(true)}
      />

      {/* Mode tabs header */}
      <div className="flex items-center justify-between px-3 py-1 border-b border-zinc-800 bg-zinc-900/80">
        <Tabs value={mode} onValueChange={(v) => onModeChange(v as 'rich' | 'markdown')}>
          <TabsList className="bg-zinc-800 border border-zinc-700 h-7">
            <TabsTrigger value="rich" className="gap-1 text-[10px] h-5 px-2">
              <FileText className="h-3 w-3" />富文本
            </TabsTrigger>
            <TabsTrigger value="markdown" className="gap-1 text-[10px] h-5 px-2">
              <Code className="h-3 w-3" />Markdown
            </TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowAIPanel(!showAIPanel)}
            className={`text-[10px] flex items-center gap-1 transition-colors ${
              showAIPanel ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-300'
            }`}
          >
            <Sparkles className="h-3 w-3" />AI助手
          </button>
        </div>
      </div>

      {/* Editor area with optional AI panel */}
      <div className="flex">
        {/* Main editor content */}
        <div className={`overflow-y-auto max-h-[calc(100vh-320px)] ${showAIPanel ? 'flex-1' : 'flex-1'}`}>
          <div className="max-w-3xl mx-auto">
            <EditorContent editor={editor} />
          </div>
        </div>

        {/* AI Assistant side panel */}
        {showAIPanel && (
          <div className="w-80 border-l border-zinc-800 bg-zinc-950/50 flex flex-col" ref={aiPanelRef}>
            <div className="flex items-center justify-between px-3 py-2 border-b border-zinc-800">
              <span className="text-xs font-medium text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5" />AI 助手
              </span>
              <button
                onClick={() => setShowAIPanel(false)}
                className="text-zinc-500 hover:text-zinc-300 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Chat messages */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[400px]">
              {aiMessages.length === 0 && (
                <div className="text-center text-zinc-600 text-xs py-8">
                  <Sparkles className="h-8 w-8 mx-auto mb-2 text-zinc-700" />
                  <p>输入问题，AI 将协助你写作</p>
                  <p className="mt-1">可以要求生成内容、优化文字、翻译等</p>
                </div>
              )}
              {aiMessages.map((msg, i) => (
                <div key={i} className={`text-sm ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
                  <div className={`inline-block max-w-[90%] rounded-lg px-3 py-2 ${
                    msg.role === 'user'
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-zinc-800 text-zinc-300'
                  }`}>
                    <p className="whitespace-pre-wrap text-xs">{msg.content}</p>
                  </div>
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => insertAIContent(msg.content)}
                      className="block mt-1 text-[10px] text-zinc-500 hover:text-emerald-400 transition-colors"
                    >
                      插入到编辑器
                    </button>
                  )}
                </div>
              ))}
              {aiLoading && (
                <div className="text-center text-zinc-500 text-xs py-2">
                  <Loader2 className="h-4 w-4 animate-spin inline mr-1" />思考中...
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-3 border-t border-zinc-800">
              <div className="flex gap-2">
                <input
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="输入问题..."
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded-md px-3 py-2 text-xs text-zinc-200 placeholder:text-zinc-500"
                  onKeyDown={(e) => { if (e.key === 'Enter') handleAISubmit(); }}
                />
                <Button
                  size="sm"
                  onClick={handleAISubmit}
                  disabled={aiLoading || !aiInput.trim()}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white h-8 w-8 p-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Status bar */}
      <div className="flex items-center justify-between px-4 py-1.5 border-t border-zinc-800 bg-zinc-950/50 text-[10px] text-zinc-500">
        <div className="flex items-center gap-4">
          <span>
            {editor?.storage.characterCount?.characters?.() ?? 0} 字符
          </span>
          <span>
            {editor?.storage.characterCount?.words?.() ?? 0} 词
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span>按 / 打开命令菜单</span>
          <span>|</span>
          <span>支持拖拽上传图片/视频/音频</span>
        </div>
      </div>

      {/* Image upload dialog */}
      <ImageUploadDialog
        open={imageDialogOpen}
        onOpenChange={setImageDialogOpen}
        onInsert={handleImageInsert}
      />
    </div>
  );
}
