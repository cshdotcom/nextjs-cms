'use client';

import { Extension } from '@tiptap/core';
import { ReactRenderer } from '@tiptap/react';
import tippy, { Instance as TippyInstance } from 'tippy.js';
import Suggestion, { SuggestionProps, SuggestionKeyDownProps } from '@tiptap/suggestion';
import {
  forwardRef, useEffect, useImperativeHandle, useState,
} from 'react';
import {
  Text, Heading1, Heading2, Heading3, Heading4, Heading5, Heading6,
  Code, Quote, Minus, List, ListOrdered, CheckSquare,
  Image as ImageIcon, Table, Youtube, Link, FileCode, Braces,
  GalleryHorizontalEnd, Video, Music, Paperclip, Globe,
  Columns2, Sigma, GitBranch, Mail, Lock, EyeOff, ChevronDown,
  FileText, Contact, LayoutGrid, Sparkles,
} from 'lucide-react';

/* ------------------------------------------------------------------ */
/*  Command items — WordPress Plus 全功能区块                            */
/* ------------------------------------------------------------------ */

interface SlashCommandItem {
  title: string;
  description: string;
  icon: React.ElementType;
  category: string;
  command: (props: { editor: unknown; range: unknown }) => void;
}

const COMMAND_ITEMS: SlashCommandItem[] = [
  // ── 基础 ──
  {
    title: '段落',
    description: '普通文本段落',
    icon: Text,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setParagraph().run();
    },
  },
  {
    title: '标题1',
    description: '大标题',
    icon: Heading1,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 1 }).run();
    },
  },
  {
    title: '标题2',
    description: '中标题',
    icon: Heading2,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 2 }).run();
    },
  },
  {
    title: '标题3',
    description: '小标题',
    icon: Heading3,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 3 }).run();
    },
  },
  {
    title: '标题4',
    description: '四级标题',
    icon: Heading4,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 4 }).run();
    },
  },
  {
    title: '标题5',
    description: '五级标题',
    icon: Heading5,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 5 }).run();
    },
  },
  {
    title: '标题6',
    description: '六级标题',
    icon: Heading6,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHeading({ level: 6 }).run();
    },
  },
  {
    title: '代码块',
    description: '带语法高亮的代码块（100+语言）',
    icon: Code,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setCodeBlock().run();
    },
  },
  {
    title: '引用块',
    description: '引用文字块',
    icon: Quote,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setBlockquote().run();
    },
  },
  {
    title: '分割线',
    description: '水平分割线',
    icon: Minus,
    category: '📝 基础',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
  // ── 列表 ──
  {
    title: '无序列表',
    description: '项目符号列表',
    icon: List,
    category: '📋 列表',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: '有序列表',
    description: '编号列表',
    icon: ListOrdered,
    category: '📋 列表',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: '任务列表',
    description: '待办事项列表',
    icon: CheckSquare,
    category: '📋 列表',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).toggleTaskList().run();
    },
  },
  // ── 媒体 ──
  {
    title: '图片',
    description: '插入图片（上传/粘贴/URL/拖拽）',
    icon: ImageIcon,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).run();
      (editor as any).view.dom.dispatchEvent(
        new CustomEvent('openImageDialog', { bubbles: true })
      );
    },
  },
  {
    title: '图片集',
    description: '图片画廊（网格/瀑布流/轮播）',
    icon: GalleryHorizontalEnd,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertGallery({ items: [], layout: 'grid', columns: 3 }).run();
    },
  },
  {
    title: '视频',
    description: '嵌入视频（YouTube/Bilibili/原生）',
    icon: Video,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入视频URL（YouTube / Bilibili / 视频文件）:');
      if (url) {
        (editor as any).chain().focus().deleteRange(range).insertVideo({ src: url }).run();
      }
    },
  },
  {
    title: 'YouTube视频',
    description: '嵌入YouTube视频',
    icon: Youtube,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入YouTube视频URL:');
      if (url) {
        (editor as any).chain().focus().deleteRange(range).setYoutubeVideo({ src: url }).run();
      }
    },
  },
  {
    title: '音频',
    description: '嵌入音频播放器',
    icon: Music,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入音频文件URL:');
      if (url) {
        (editor as any).chain().focus().deleteRange(range).insertAudio({ src: url, title: '音频' }).run();
      }
    },
  },
  {
    title: '文件下载',
    description: '文件下载链接卡片',
    icon: Paperclip,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入文件URL:');
      if (url) {
        const name = url.split('/').pop() || '下载文件';
        (editor as any).chain().focus().deleteRange(range).insertFileAttachment({ url, name, size: '', mimeType: '' }).run();
      }
    },
  },
  {
    title: '嵌入网页',
    description: '嵌入外部网页（iframe）',
    icon: Globe,
    category: '🖼️ 媒体',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入要嵌入的网页URL:');
      if (url) {
        (editor as any).chain().focus().deleteRange(range).insertIframe({ src: url }).run();
      }
    },
  },
  // ── 布局 ──
  {
    title: '表格',
    description: '插入3x3表格（支持合并单元格）',
    icon: Table,
    category: '📐 布局',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain()
        .focus()
        .deleteRange(range)
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    },
  },
  {
    title: '分栏布局',
    description: '多列布局（2-4栏）',
    icon: Columns2,
    category: '📐 布局',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertColumnBlock(2).run();
    },
  },
  {
    title: '折叠区块',
    description: '可折叠/展开的内容区块',
    icon: ChevronDown,
    category: '📐 布局',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertDetails({ summary: '点击展开', open: false }).run();
    },
  },
  {
    title: '链接',
    description: '插入链接',
    icon: Link,
    category: '📐 布局',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const url = window.prompt('输入链接URL:');
      if (url) {
        const text = window.prompt('链接文字（留空使用URL）:') || url;
        (editor as any).chain()
          .focus()
          .deleteRange(range)
          .insertContent({ type: 'text', text, marks: [{ type: 'link', attrs: { href: url } }] })
          .run();
      }
    },
  },
  // ── 高级 ──
  {
    title: 'HTML块',
    description: '插入自定义HTML代码块',
    icon: FileCode,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const html = window.prompt('输入HTML代码:');
      if (html) {
        (editor as any).chain().focus().deleteRange(range).insertContent(html).run();
      }
    },
  },
  {
    title: 'Markdown块',
    description: '插入Markdown内容块',
    icon: Braces,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const md = window.prompt('输入Markdown内容:');
      if (md) {
        (editor as any).chain().focus().deleteRange(range).setContent(md).run();
      }
    },
  },
  {
    title: 'KaTeX块级公式',
    description: '数学公式（块级显示）',
    icon: Sigma,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertKatexBlock('E = mc^2').run();
    },
  },
  {
    title: 'KaTeX行内公式',
    description: '数学公式（行内显示）',
    icon: Sigma,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      const formula = window.prompt('输入LaTeX公式:', 'x^2 + y^2 = r^2');
      if (formula) {
        (editor as any).chain().focus().deleteRange(range).insertKatexInline(formula).run();
      }
    },
  },
  {
    title: 'Mermaid图表',
    description: '文本绘图（流程图/时序图/类图等）',
    icon: GitBranch,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertMermaid({ code: '', theme: 'dark' }).run();
    },
  },
  {
    title: '联系表单',
    description: '插入联系表单区块',
    icon: Mail,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertContactForm({
        fields: [
          { name: 'name', type: 'text', label: '姓名', required: true },
          { name: 'email', type: 'email', label: '邮箱', required: true },
          { name: 'message', type: 'textarea', label: '留言', required: true },
        ],
        submitText: '提交',
        recipientEmail: '',
      }).run();
    },
  },
  {
    title: '受限内容',
    description: '仅登录用户/输入密码可见的内容',
    icon: Lock,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertRestrictedContent({
        restrictionType: 'login',
        password: '',
        roles: '',
      }).run();
    },
  },
  {
    title: '隐藏内容卡片',
    description: '点击显示的隐藏/剧透内容',
    icon: EyeOff,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertHiddenContent({
        title: '隐藏内容',
        buttonText: '点击显示',
      }).run();
    },
  },
  {
    title: '分栏卡片',
    description: '卡片式分栏布局',
    icon: LayoutGrid,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      (editor as any).chain().focus().deleteRange(range).insertColumnBlock(2).run();
    },
  },
  {
    title: 'RAG智能问答',
    description: 'AI智能问答面板',
    icon: Sparkles,
    category: '⚡ 高级',
    command: ({ editor, range }: { editor: any; range: any }) => {
      // RAG panel is triggered via the AI assistant feature
      (editor as any).chain().focus().deleteRange(range).run();
      (editor as any).view.dom.dispatchEvent(
        new CustomEvent('openAIPanel', { bubbles: true })
      );
    },
  },
];

/* ------------------------------------------------------------------ */
/*  React component rendered by tippy                                  */
/* ------------------------------------------------------------------ */

const SlashCommandList = forwardRef<{ onKeyDown: (props: SuggestionKeyDownProps) => boolean }, SuggestionProps>(
  function SlashCommandListInner(props, ref) {
    const [selectedIndex, setSelectedIndex] = useState(0);

    const items = props.items as SlashCommandItem[];

    // Group items by category
    const categories = items.reduce<Record<string, SlashCommandItem[]>>((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});

    useEffect(() => {
      setSelectedIndex(0);
    }, [items]);

    useImperativeHandle(ref, () => ({
      onKeyDown: ({ event }: SuggestionKeyDownProps) => {
        if (event.key === 'ArrowUp') {
          setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
          return true;
        }
        if (event.key === 'ArrowDown') {
          setSelectedIndex((prev) => (prev + 1) % items.length);
          return true;
        }
        if (event.key === 'Enter') {
          const item = items[selectedIndex];
          if (item) props.command(item);
          return true;
        }
        return false;
      },
    }));

    if (items.length === 0) {
      return (
        <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl p-3 text-sm text-zinc-500">
          没有匹配的命令
        </div>
      );
    }

    let flatIndex = 0;

    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl py-1 w-72 max-h-96 overflow-y-auto scrollbar-thin">
        {Object.entries(categories).map(([category, catItems]) => (
          <div key={category}>
            <div className="px-3 py-1.5 text-[10px] font-semibold text-zinc-500 uppercase tracking-wider sticky top-0 bg-zinc-900 z-10">
              {category}
            </div>
            {catItems.map((item) => {
              const idx = flatIndex++;
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.title}
                  className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-emerald-500/10 text-emerald-400'
                      : 'text-zinc-300 hover:bg-zinc-800'
                  }`}
                  onClick={() => props.command(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                >
                  <item.icon className={`h-4 w-4 shrink-0 ${isSelected ? 'text-emerald-400' : 'text-zinc-500'}`} />
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{item.title}</div>
                    <div className="text-[10px] text-zinc-500 truncate">{item.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    );
  }
);

/* ------------------------------------------------------------------ */
/*  Tiptap extension                                                   */
/* ------------------------------------------------------------------ */

export const SlashCommand = Extension.create({
  name: 'slashCommand',

  addOptions() {
    return {
      suggestion: {
        char: '/',
        command: ({
          editor,
          range,
          props,
        }: {
          editor: any;
          range: any;
          props: SlashCommandItem;
        }) => {
          props.command({ editor, range });
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
        items: ({ query }: { query: string }) => {
          const q = query.toLowerCase();
          return COMMAND_ITEMS.filter(
            (item) =>
              item.title.toLowerCase().includes(q) ||
              item.description.toLowerCase().includes(q) ||
              item.category.toLowerCase().includes(q)
          );
        },
        render: () => {
          let component: ReactRenderer<{ onKeyDown: (props: SuggestionKeyDownProps) => boolean }>;
          let popup: TippyInstance[];

          return {
            onStart: (props: SuggestionProps) => {
              component = new ReactRenderer(SlashCommandList, {
                props,
                editor: props.editor,
              });

              if (!props.clientRect) return;

              popup = tippy('body', {
                getReferenceClientRect: props.clientRect as () => DOMRect,
                appendTo: () => document.body,
                content: component.element,
                showOnCreate: true,
                interactive: true,
                trigger: 'manual',
                placement: 'bottom-start',
                zIndex: 99999,
              });
            },
            onUpdate(props: SuggestionProps) {
              component?.updateProps(props);
              if (props.clientRect) {
                popup?.[0]?.setProps({
                  getReferenceClientRect: props.clientRect as () => DOMRect,
                });
              }
            },
            onKeyDown(props: SuggestionKeyDownProps) {
              if (props.event.key === 'Escape') {
                popup?.[0]?.hide();
                return true;
              }
              return component?.ref?.onKeyDown(props) ?? false;
            },
            onExit() {
              popup?.[0]?.destroy();
              component?.destroy();
            },
          };
        },
      }),
    ];
  },
});

export default SlashCommand;
