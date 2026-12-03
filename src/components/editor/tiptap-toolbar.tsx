'use client';

import { type Editor } from '@tiptap/react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from '@/components/ui/dropdown-menu';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import {
  Bold, Italic, Underline, Strikethrough, Code, Highlighter,
  Heading1, Heading2, Heading3, Heading4, Heading5, Heading6,
  List, ListOrdered, CheckSquare, AlignLeft, AlignCenter, AlignRight, AlignJustify,
  Image as ImageIcon, Link, Table as TableIcon, CodeXml, Youtube, Minus, Quote,
  Undo2, Redo2, Superscript, Subscript, ChevronDown, Type, Pilcrow,
  Table2, Rows3, Columns3, Trash2,
  Plus, Search, Replace, Palette, Video, Music, Paperclip, Globe,
  Columns2, Sigma, GitBranch, Mail, Lock, EyeOff, GalleryHorizontalEnd,
  ChevronDownSquare, Sparkles, FolderOpen,
} from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { useState, useCallback } from 'react';

interface ToolbarProps {
  editor: Editor | null;
  onOpenImageDialog?: () => void;
  onOpenFindReplace?: () => void;
  onOpenAIPanel?: () => void;
}

function ToolbarButton({
  onClick,
  isActive = false,
  disabled = false,
  tooltip,
  children,
}: {
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  tooltip: string;
  children: React.ReactNode;
}) {
  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClick}
            disabled={disabled}
            className={`h-8 w-8 p-0 ${
              isActive
                ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-400'
                : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
            }`}
          >
            {children}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" className="text-xs bg-zinc-800 border-zinc-700 text-zinc-300">
          {tooltip}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}

function ToolbarSeparator() {
  return <div className="w-px h-6 bg-zinc-800 mx-0.5" />;
}

/* ── Table Size Grid Picker ─────────────────────────────── */
function TableSizePicker({ editor }: { editor: Editor }) {
  const [hoveredCell, setHoveredCell] = useState<{ row: number; col: number } | null>(null);
  const maxRows = 6;
  const maxCols = 6;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`h-8 gap-1 px-2 ${
            editor.isActive('table')
              ? 'bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-400'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
          }`}
        >
          <TableIcon className="h-4 w-4" />
          <ChevronDown className="h-3 w-3" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto bg-zinc-900 border-zinc-700 p-3" align="start">
        {/* Size grid */}
        <div
          className="grid gap-0.5 mb-2"
          style={{ gridTemplateColumns: `repeat(${maxCols}, 1fr)` }}
          onMouseLeave={() => setHoveredCell(null)}
        >
          {Array.from({ length: maxRows }, (_, r) =>
            Array.from({ length: maxCols }, (_, c) => {
              const isHighlighted = hoveredCell && r <= hoveredCell.row && c <= hoveredCell.col;
              return (
                <div
                  key={`${r}-${c}`}
                  className={`w-5 h-5 border border-zinc-700 cursor-pointer transition-colors ${
                    isHighlighted ? 'bg-emerald-500/40 border-emerald-500/50' : 'bg-zinc-800 hover:bg-zinc-700'
                  }`}
                  onMouseEnter={() => setHoveredCell({ row: r, col: c })}
                  onClick={() => {
                    editor.chain().focus().insertTable({ rows: r + 1, cols: c + 1, withHeaderRow: true }).run();
                  }}
                />
              );
            })
          )}
        </div>
        {/* Size label */}
        <p className="text-center text-xs text-zinc-500">
          {hoveredCell ? `${hoveredCell.col + 1} × ${hoveredCell.row + 1}` : '选择表格大小'}
        </p>

        {/* Table operations when in table */}
        {editor.isActive('table') && (
          <>
            <div className="border-t border-zinc-800 mt-2 pt-2 space-y-0.5">
              <DropdownMenuItem onClick={() => editor.chain().focus().addRowBefore().run()} className="text-zinc-300 text-xs">
                <Rows3 className="h-3.5 w-3.5 mr-2" />在上方插入行
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().addRowAfter().run()} className="text-zinc-300 text-xs">
                <Rows3 className="h-3.5 w-3.5 mr-2" />在下方插入行
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().addColumnBefore().run()} className="text-zinc-300 text-xs">
                <Columns3 className="h-3.5 w-3.5 mr-2" />在左侧插入列
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().addColumnAfter().run()} className="text-zinc-300 text-xs">
                <Columns3 className="h-3.5 w-3.5 mr-2" />在右侧插入列
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().mergeCells().run()} className="text-zinc-300 text-xs" disabled={!editor.can().mergeCells()}>
                <Table2 className="h-3.5 w-3.5 mr-2" />合并单元格
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().splitCell().run()} className="text-zinc-300 text-xs" disabled={!editor.can().splitCell()}>
                <Table2 className="h-3.5 w-3.5 mr-2" />拆分单元格
              </DropdownMenuItem>
              <DropdownMenuSeparator className="bg-zinc-800" />
              <DropdownMenuItem onClick={() => editor.chain().focus().deleteRow().run()} className="text-red-400 text-xs">
                <Trash2 className="h-3.5 w-3.5 mr-2" />删除行
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().deleteColumn().run()} className="text-red-400 text-xs">
                <Trash2 className="h-3.5 w-3.5 mr-2" />删除列
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => editor.chain().focus().deleteTable().run()} className="text-red-400 text-xs">
                <Trash2 className="h-3.5 w-3.5 mr-2" />删除表格
              </DropdownMenuItem>
            </div>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
}

/* ── 颜色选择器 ────────────────────────────────────────── */
function ColorPicker({ editor }: { editor: Editor }) {
  const colors = [
    '#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e',
    '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6',
    '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899',
    '#f43f5e', '#ffffff', '#a1a1aa', '#71717a', '#52525b',
    '#3f3f46', '#27272a', '#18181b', '#000000',
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800">
          <Palette className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-48 bg-zinc-900 border-zinc-700 p-2" align="start">
        <p className="text-xs text-zinc-500 mb-2">文字颜色</p>
        <div className="grid grid-cols-6 gap-1">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => editor.chain().focus().setColor(color).run()}
              className="w-6 h-6 rounded border border-zinc-700 hover:scale-110 transition-transform"
              style={{ backgroundColor: color }}
              title={color}
            />
          ))}
        </div>
        <div className="mt-2 pt-2 border-t border-zinc-800">
          <button
            onClick={() => editor.chain().focus().unsetColor().run()}
            className="w-full text-xs text-zinc-400 hover:text-zinc-200 py-1"
          >
            重置颜色
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ── 高亮颜色选择器 ────────────────────────────────────── */
function HighlightColorPicker({ editor }: { editor: Editor }) {
  const colors = [
    { label: '黄色', value: '#fef08a' },
    { label: '绿色', value: '#bbf7d0' },
    { label: '蓝色', value: '#bfdbfe' },
    { label: '紫色', value: '#e9d5ff' },
    { label: '红色', value: '#fecaca' },
    { label: '橙色', value: '#fed7aa' },
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className={`h-8 w-8 p-0 ${
            editor.isActive('highlight')
              ? 'bg-emerald-500/15 text-emerald-400'
              : 'text-zinc-400 hover:text-white hover:bg-zinc-800'
          }`}
        >
          <Highlighter className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-40 bg-zinc-900 border-zinc-700 p-2" align="start">
        <p className="text-xs text-zinc-500 mb-2">高亮颜色</p>
        <div className="space-y-1">
          {colors.map((c) => (
            <button
              key={c.value}
              onClick={() => editor.chain().focus().toggleHighlight({ color: c.value }).run()}
              className="w-full flex items-center gap-2 px-2 py-1 rounded text-xs text-zinc-300 hover:bg-zinc-800"
            >
              <span className="w-4 h-4 rounded border border-zinc-600" style={{ backgroundColor: c.value }} />
              {c.label}
            </button>
          ))}
          <button
            onClick={() => editor.chain().focus().unsetHighlight().run()}
            className="w-full text-xs text-zinc-400 hover:text-zinc-200 py-1"
          >
            取消高亮
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

export function TiptapToolbar({ editor, onOpenImageDialog, onOpenFindReplace, onOpenAIPanel }: ToolbarProps) {
  const [findText, setFindText] = useState('');
  const [replaceText, setReplaceText] = useState('');
  const [showFindReplace, setShowFindReplace] = useState(false);

  // Simple find in content - hooks must be before any conditional returns
  const handleFind = useCallback(() => {
    if (!findText || !editor) return;
    const { view } = editor;
    const { state } = view;
    const { doc } = state;
    let found = false;

    doc.descendants((node, pos) => {
      if (found) return false;
      if (node.isText && node.text) {
        const index = node.text.indexOf(findText);
        if (index !== -1) {
          const from = pos + index;
          const to = from + findText.length;
          view.dispatch(state.tr.setSelection(state.selection.constructor.near(state.tr.setSelection(
            (state.selection.constructor as any).create(state.doc, from, to)
          ))));
          view.focus();
          found = true;
          return false;
        }
      }
    });
  }, [findText, editor]);

  const handleReplace = useCallback(() => {
    if (!findText || !replaceText || !editor) return;
    const { from, to } = editor.state.selection;
    const selectedText = editor.state.doc.textBetween(from, to);
    if (selectedText === findText) {
      editor.chain().focus().insertContentAt({ from, to }, replaceText).run();
    }
    handleFind();
  }, [findText, replaceText, editor, handleFind]);

  const handleReplaceAll = useCallback(() => {
    if (!findText || !replaceText || !editor) return;
    const { view } = editor;
    const { state } = view;
    const { doc } = state;
    const tr = state.tr;
    let offset = 0;

    doc.descendants((node, pos) => {
      if (node.isText && node.text) {
        let searchText = node.text;
        let searchPos = 0;
        while (true) {
          const index = searchText.indexOf(findText, searchPos);
          if (index === -1) break;
          const from = pos + index + offset;
          const to = from + findText.length;
          tr.replaceWith(from, to, state.schema.text(replaceText));
          offset += replaceText.length - findText.length;
          searchPos = index + findText.length;
        }
      }
    });
    view.dispatch(tr);
  }, [findText, replaceText, editor]);

  if (!editor) return null;

  const currentHeadingLevel = (() => {
    for (let i = 1; i <= 6; i++) {
      if (editor.isActive('heading', { level: i })) return i;
    }
    return null;
  })();

  const headingLabel = currentHeadingLevel
    ? `H${currentHeadingLevel}`
    : '段落';

  return (
    <div className="flex flex-col">
      {/* Main toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 p-1.5 bg-zinc-900 border-b border-zinc-800">
        {/* Heading dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 gap-1 px-2 text-zinc-300 hover:text-white hover:bg-zinc-800 min-w-[80px] justify-between"
            >
              {currentHeadingLevel ? (
                <span className="text-emerald-400 font-bold">{headingLabel}</span>
              ) : (
                <span className="flex items-center gap-1"><Pilcrow className="h-3.5 w-3.5" />段落</span>
              )}
              <ChevronDown className="h-3 w-3 text-zinc-500" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-zinc-900 border-zinc-700" align="start">
            <DropdownMenuItem
              onClick={() => editor.chain().focus().setParagraph().run()}
              className={!currentHeadingLevel ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-300'}
            >
              <Pilcrow className="h-4 w-4 mr-2" />段落
            </DropdownMenuItem>
            {[1, 2, 3, 4, 5, 6].map((level) => {
              const HeadingIcon = [Heading1, Heading2, Heading3, Heading4, Heading5, Heading6][level - 1];
              return (
                <DropdownMenuItem
                  key={level}
                  onClick={() => editor.chain().focus().setHeading({ level: level as 1|2|3|4|5|6 }).run()}
                  className={currentHeadingLevel === level ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-300'}
                >
                  <HeadingIcon className="h-4 w-4 mr-2" />标题 {level}
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <ToolbarSeparator />

        {/* Text formatting */}
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBold().run()}
          isActive={editor.isActive('bold')}
          tooltip="加粗 (Ctrl+B)"
        >
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleItalic().run()}
          isActive={editor.isActive('italic')}
          tooltip="斜体 (Ctrl+I)"
        >
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          isActive={editor.isActive('underline')}
          tooltip="下划线 (Ctrl+U)"
        >
          <Underline className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleStrike().run()}
          isActive={editor.isActive('strike')}
          tooltip="删除线 (Ctrl+Shift+X)"
        >
          <Strikethrough className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleCode().run()}
          isActive={editor.isActive('code')}
          tooltip="行内代码 (Ctrl+E)"
        >
          <Code className="h-4 w-4" />
        </ToolbarButton>
        <HighlightColorPicker editor={editor} />
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleSuperscript().run()}
          isActive={editor.isActive('superscript')}
          tooltip="上标"
        >
          <Superscript className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleSubscript().run()}
          isActive={editor.isActive('subscript')}
          tooltip="下标"
        >
          <Subscript className="h-4 w-4" />
        </ToolbarButton>
        <ColorPicker editor={editor} />

        <ToolbarSeparator />

        {/* Lists */}
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          isActive={editor.isActive('bulletList')}
          tooltip="无序列表"
        >
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          isActive={editor.isActive('orderedList')}
          tooltip="有序列表"
        >
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleTaskList().run()}
          isActive={editor.isActive('taskList')}
          tooltip="任务列表"
        >
          <CheckSquare className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        {/* Alignment */}
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
          isActive={editor.isActive({ textAlign: 'left' })}
          tooltip="左对齐 (Ctrl+Shift+L)"
        >
          <AlignLeft className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
          isActive={editor.isActive({ textAlign: 'center' })}
          tooltip="居中 (Ctrl+Shift+E)"
        >
          <AlignCenter className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
          isActive={editor.isActive({ textAlign: 'right' })}
          tooltip="右对齐 (Ctrl+Shift+R)"
        >
          <AlignRight className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
          isActive={editor.isActive({ textAlign: 'justify' })}
          tooltip="两端对齐 (Ctrl+Shift+J)"
        >
          <AlignJustify className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        {/* Block elements */}
        <ToolbarButton
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          isActive={editor.isActive('blockquote')}
          tooltip="引用 (Ctrl+Shift+B)"
        >
          <Quote className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setCodeBlock().run()}
          isActive={editor.isActive('codeBlock')}
          tooltip="代码块 (Ctrl+Alt+C)"
        >
          <CodeXml className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          tooltip="分割线"
        >
          <Minus className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        {/* Insert: Images, Video, Audio, etc */}
        <ToolbarButton onClick={() => onOpenImageDialog?.()} tooltip="插入图片">
          <ImageIcon className="h-4 w-4" />
        </ToolbarButton>

        {/* Media insert dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-zinc-400 hover:text-white hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-zinc-900 border-zinc-700 w-56" align="start">
            <DropdownMenuLabel className="text-zinc-500 text-[10px]">插入区块</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => onOpenImageDialog?.()} className="text-zinc-300">
              <ImageIcon className="h-4 w-4 mr-2" />图片（上传/媒体库/URL）
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              const url = prompt('输入视频URL:');
              if (url) editor.chain().focus().insertVideo({ src: url }).run();
            }} className="text-zinc-300">
              <Video className="h-4 w-4 mr-2" />视频
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              const url = prompt('输入音频URL:');
              if (url) editor.chain().focus().insertAudio({ src: url, title: '音频' }).run();
            }} className="text-zinc-300">
              <Music className="h-4 w-4 mr-2" />音频
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertGallery({ items: [], layout: 'grid', columns: 3 }).run()} className="text-zinc-300">
              <GalleryHorizontalEnd className="h-4 w-4 mr-2" />图片集
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              const url = prompt('输入文件URL:');
              if (url) editor.chain().focus().insertFileAttachment({ url, name: url.split('/').pop() || '文件', size: '', mimeType: '' }).run();
            }} className="text-zinc-300">
              <Paperclip className="h-4 w-4 mr-2" />文件下载
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              const url = prompt('输入网页URL:');
              if (url) editor.chain().focus().insertIframe({ src: url }).run();
            }} className="text-zinc-300">
              <Globe className="h-4 w-4 mr-2" />嵌入网页
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-zinc-800" />
            <DropdownMenuLabel className="text-zinc-500 text-[10px]">布局</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} className="text-zinc-300">
              <TableIcon className="h-4 w-4 mr-2" />表格
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertColumnBlock(2).run()} className="text-zinc-300">
              <Columns2 className="h-4 w-4 mr-2" />分栏布局
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertDetails({ summary: '点击展开', open: false }).run()} className="text-zinc-300">
              <ChevronDownSquare className="h-4 w-4 mr-2" />折叠区块
            </DropdownMenuItem>
            <DropdownMenuSeparator className="bg-zinc-800" />
            <DropdownMenuLabel className="text-zinc-500 text-[10px]">高级区块</DropdownMenuLabel>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertKatexBlock('E = mc^2').run()} className="text-zinc-300">
              <Sigma className="h-4 w-4 mr-2" />KaTeX数学公式
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertMermaid({ code: '', theme: 'dark' }).run()} className="text-zinc-300">
              <GitBranch className="h-4 w-4 mr-2" />Mermaid图表
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => {
              editor.chain().focus().insertContactForm({
                fields: [
                  { name: 'name', type: 'text', label: '姓名', required: true },
                  { name: 'email', type: 'email', label: '邮箱', required: true },
                  { name: 'message', type: 'textarea', label: '留言', required: true },
                ],
                submitText: '提交',
                recipientEmail: '',
              }).run();
            }} className="text-zinc-300">
              <Mail className="h-4 w-4 mr-2" />联系表单
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertRestrictedContent({ restrictionType: 'login', password: '', roles: '' }).run()} className="text-zinc-300">
              <Lock className="h-4 w-4 mr-2" />受限内容
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => editor.chain().focus().insertHiddenContent({ title: '隐藏内容', buttonText: '点击显示' }).run()} className="text-zinc-300">
              <EyeOff className="h-4 w-4 mr-2" />隐藏内容卡片
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Link */}
        <ToolbarButton
          onClick={() => {
            const url = window.prompt('输入链接URL:');
            if (url) {
              if (editor.state.selection.empty) {
                const text = window.prompt('链接文字:') || url;
                editor.chain().focus().insertContent({
                  type: 'text',
                  text,
                  marks: [{ type: 'link', attrs: { href: url } }],
                }).run();
              } else {
                editor.chain().focus().setLink({ href: url }).run();
              }
            }
          }}
          isActive={editor.isActive('link')}
          tooltip="插入链接 (Ctrl+K)"
        >
          <Link className="h-4 w-4" />
        </ToolbarButton>
        {editor.isActive('link') && (
          <ToolbarButton
            onClick={() => editor.chain().focus().unsetLink().run()}
            tooltip="取消链接"
          >
            <Link className="h-4 w-4 text-red-400" />
          </ToolbarButton>
        )}

        {/* Table - new grid picker */}
        <TableSizePicker editor={editor} />

        <ToolbarSeparator />

        {/* Find & Replace */}
        <ToolbarButton
          onClick={() => setShowFindReplace(!showFindReplace)}
          tooltip="查找替换 (Ctrl+F)"
          isActive={showFindReplace}
        >
          <Search className="h-4 w-4" />
        </ToolbarButton>

        {/* AI Assistant */}
        <ToolbarButton
          onClick={() => onOpenAIPanel?.()}
          tooltip="AI 助手"
        >
          <Sparkles className="h-4 w-4" />
        </ToolbarButton>

        <ToolbarSeparator />

        {/* Undo / Redo */}
        <ToolbarButton
          onClick={() => editor.chain().focus().undo().run()}
          disabled={!editor.can().undo()}
          tooltip="撤销 (Ctrl+Z)"
        >
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton
          onClick={() => editor.chain().focus().redo().run()}
          disabled={!editor.can().redo()}
          tooltip="重做 (Ctrl+Shift+Z)"
        >
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
      </div>

      {/* Find & Replace bar */}
      {showFindReplace && (
        <div className="flex items-center gap-2 px-3 py-2 bg-zinc-900/80 border-b border-zinc-800">
          <Search className="h-4 w-4 text-zinc-500 shrink-0" />
          <Input
            value={findText}
            onChange={(e) => setFindText(e.target.value)}
            placeholder="查找..."
            className="h-7 w-40 bg-zinc-800 border-zinc-700 text-white text-sm"
            onKeyDown={(e) => { if (e.key === 'Enter') handleFind(); }}
          />
          <Button variant="ghost" size="sm" onClick={handleFind} className="h-7 text-xs text-zinc-300">查找</Button>
          <div className="w-px h-5 bg-zinc-800" />
          <Replace className="h-4 w-4 text-zinc-500 shrink-0" />
          <Input
            value={replaceText}
            onChange={(e) => setReplaceText(e.target.value)}
            placeholder="替换为..."
            className="h-7 w-40 bg-zinc-800 border-zinc-700 text-white text-sm"
            onKeyDown={(e) => { if (e.key === 'Enter') handleReplace(); }}
          />
          <Button variant="ghost" size="sm" onClick={handleReplace} className="h-7 text-xs text-zinc-300">替换</Button>
          <Button variant="ghost" size="sm" onClick={handleReplaceAll} className="h-7 text-xs text-zinc-300">全部替换</Button>
          <Button variant="ghost" size="sm" onClick={() => setShowFindReplace(false)} className="h-7 ml-auto text-zinc-500">
            ✕
          </Button>
        </div>
      )}
    </div>
  );
}
