'use client';

import { useState, useCallback, useMemo } from 'react';
import { useAppStore } from '@/lib/store';
import type { MarkdownContent } from '@/types';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/ui/separator';
import {
  Bold, Italic, Strikethrough, Code, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Link, Image, Table, Minus,
  ChevronRight, SquareFunction, Subscript, Superscript,
  CheckSquare, FileCode, BookOpen
} from 'lucide-react';
import { MarkdownRenderer } from '@/components/markdown/markdown-renderer';
import { toast } from 'sonner';

interface ToolbarAction {
  icon: React.ReactNode;
  label: string;
  prefix: string;
  suffix: string;
  block?: boolean;
}

const TOOLBAR_ACTIONS: ToolbarAction[] = [
  { icon: <Heading1 className="h-3.5 w-3.5" />, label: '一级标题', prefix: '# ', suffix: '', block: true },
  { icon: <Heading2 className="h-3.5 w-3.5" />, label: '二级标题', prefix: '## ', suffix: '', block: true },
  { icon: <Heading3 className="h-3.5 w-3.5" />, label: '三级标题', prefix: '### ', suffix: '', block: true },
  { icon: <Bold className="h-3.5 w-3.5" />, label: '加粗', prefix: '**', suffix: '**' },
  { icon: <Italic className="h-3.5 w-3.5" />, label: '斜体', prefix: '*', suffix: '*' },
  { icon: <Strikethrough className="h-3.5 w-3.5" />, label: '删除线', prefix: '~~', suffix: '~~' },
  { icon: <Code className="h-3.5 w-3.5" />, label: '行内代码', prefix: '`', suffix: '`' },
  { icon: <FileCode className="h-3.5 w-3.5" />, label: '代码块', prefix: '```\n', suffix: '\n```', block: true },
  { icon: <Quote className="h-3.5 w-3.5" />, label: '引用', prefix: '> ', suffix: '', block: true },
  { icon: <List className="h-3.5 w-3.5" />, label: '无序列表', prefix: '- ', suffix: '', block: true },
  { icon: <ListOrdered className="h-3.5 w-3.5" />, label: '有序列表', prefix: '1. ', suffix: '', block: true },
  { icon: <CheckSquare className="h-3.5 w-3.5" />, label: '任务列表', prefix: '- [ ] ', suffix: '', block: true },
  { icon: <Link className="h-3.5 w-3.5" />, label: '链接', prefix: '[', suffix: '](url)' },
  { icon: <Image className="h-3.5 w-3.5" alt="" />, label: '图片', prefix: '![alt](', suffix: ')' },
  { icon: <Table className="h-3.5 w-3.5" />, label: '表格', prefix: '| 列1 | 列2 | 列3 |\n| --- | --- | --- |\n| ', suffix: ' | 数据 | 数据 |', block: true },
  { icon: <Minus className="h-3.5 w-3.5" />, label: '分隔线', prefix: '\n---\n', suffix: '', block: true },
  { icon: <SquareFunction className="h-3.5 w-3.5" />, label: '数学公式(行间)', prefix: '$$', suffix: '$$', block: true },
  { icon: <Subscript className="h-3.5 w-3.5" />, label: '数学公式(行内)', prefix: '$', suffix: '$' },
  { icon: <BookOpen className="h-3.5 w-3.5" />, label: '脚注', prefix: '[^1]', suffix: '' },
];

const TEMPLATES = {
  mathExample: `## 数学公式示例

行内公式：$E = mc^2$

行间公式：

$$
\\int_{-\\infty}^{\\infty} e^{-x^2} dx = \\sqrt{\\pi}
$$

矩阵：

$$
\\begin{pmatrix}
a & b \\\\
c & d
\\end{pmatrix}
$$`,
  mermaidExample: `## 流程图示例

\`\`\`mermaid
graph TD
    A[开始] --> B{判断}
    B -->|是| C[执行操作]
    B -->|否| D[结束]
    C --> D
\`\`\``,
  fullExample: `## 完整 Markdown 功能展示

### 文本格式

**加粗文本**、*斜体文本*、~~删除线~~、\`行内代码\`

### 列表

- 无序列表项 1
- 无序列表项 2
  - 嵌套列表项

1. 有序列表项 1
2. 有序列表项 2

- [x] 已完成任务
- [ ] 待完成任务

### 引用

> 这是一段引用文本
> 可以多行

### 表格

| 功能 | 支持 | 说明 |
| --- | --- | --- |
| GFM | ✅ | GitHub风格Markdown |
| 数学 | ✅ | KaTeX渲染 |
| Mermaid | ✅ | 图表支持 |

### 代码块

\`\`\`javascript
function hello() {
  console.log("Hello World!");
}
\`\`\`

### 数学公式

行内：$x^2 + y^2 = r^2$

$$
\\nabla \\times \\mathbf{E} = -\\frac{\\partial \\mathbf{B}}{\\partial t}
$$

### 链接与图片

[访问官网](https://example.com)

![示例图片](https://picsum.photos/seed/demo/600/300)

---

### 脚注

这是一段带有脚注的文本[^1]。

[^1]: 这是脚注的内容`,
};

export function MarkdownEditorPanel({ blockId, content }: { blockId: string; content: MarkdownContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [textareaRef, setTextareaRef] = useState<HTMLTextAreaElement | null>(null);

  const insertMarkdown = useCallback((action: ToolbarAction) => {
    if (!textareaRef) {
      toast.error('请先点击编辑区域');
      return;
    }

    const start = textareaRef.selectionStart;
    const end = textareaRef.selectionEnd;
    const selectedText = content.content.substring(start, end);
    const beforeText = content.content.substring(0, start);
    const afterText = content.content.substring(end);

    let newContent: string;
    if (action.block) {
      // Block-level: ensure we're on a new line
      const needNewline = beforeText.length > 0 && !beforeText.endsWith('\n');
      const prefix = needNewline ? '\n' + action.prefix : action.prefix;
      newContent = beforeText + prefix + (selectedText || '文本') + action.suffix + afterText;
    } else {
      newContent = beforeText + action.prefix + (selectedText || '文本') + action.suffix + afterText;
    }

    updateBlock(blockId, JSON.stringify({ content: newContent }));

    // Set cursor position after update
    requestAnimationFrame(() => {
      if (textareaRef) {
        const newCursorPos = start + action.prefix.length + (selectedText || '文本').length + action.suffix.length;
        textareaRef.focus();
        textareaRef.setSelectionRange(
          start + action.prefix.length,
          newCursorPos
        );
      }
    });
  }, [textareaRef, content.content, blockId, updateBlock]);

  const insertTemplate = useCallback((templateKey: keyof typeof TEMPLATES) => {
    const template = TEMPLATES[templateKey];
    const newContent = content.content ? content.content + '\n\n' + template : template;
    updateBlock(blockId, JSON.stringify({ content: newContent }));
    toast.success('模板已插入');
  }, [content.content, blockId, updateBlock]);

  return (
    <div className="space-y-3">
      <Tabs value={tab} onValueChange={(v) => setTab(v as 'edit' | 'preview')}>
        <TabsList className="w-full">
          <TabsTrigger value="edit" className="flex-1">编辑</TabsTrigger>
          <TabsTrigger value="preview" className="flex-1">预览</TabsTrigger>
        </TabsList>

        <TabsContent value="edit">
          {/* Toolbar */}
          <div className="border rounded-lg bg-muted/30 p-1.5">
            {/* Main formatting toolbar */}
            <div className="flex flex-wrap gap-0.5">
              {TOOLBAR_ACTIONS.map((action) => (
                <Button
                  key={action.label}
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  title={action.label}
                  onClick={() => insertMarkdown(action)}
                >
                  {action.icon}
                </Button>
              ))}
            </div>

            <Separator className="my-1.5" />

            {/* Template quick-insert */}
            <div className="flex items-center gap-1">
              <span className="text-[10px] text-muted-foreground px-1 shrink-0">模板:</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] px-2 gap-1"
                onClick={() => insertTemplate('mathExample')}
              >
                <SquareFunction className="h-3 w-3" />数学公式
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] px-2 gap-1"
                onClick={() => insertTemplate('mermaidExample')}
              >
                <ChevronRight className="h-3 w-3" />Mermaid图表
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 text-[10px] px-2 gap-1"
                onClick={() => insertTemplate('fullExample')}
              >
                <FileCode className="h-3 w-3" />完整示例
              </Button>
            </div>
          </div>

          {/* Editor textarea */}
          <Textarea
            ref={setTextareaRef}
            value={content.content}
            onChange={(e) => updateBlock(blockId, JSON.stringify({ content: e.target.value }))}
            rows={16}
            className="font-mono text-sm leading-relaxed"
            placeholder="在此输入 Markdown 内容...&#10;&#10;支持：标题、加粗、斜体、代码块、数学公式、Mermaid图表、表格、任务列表、脚注等"
          />
        </TabsContent>

        <TabsContent value="preview">
          <div className="border rounded-lg bg-muted/20 min-h-[300px] overflow-auto p-4">
            <MarkdownRenderer content={content.content} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
