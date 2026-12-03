/**
 * 自定义 Tiptap 编辑器扩展 - 统一导出
 *
 * 所有扩展均使用 @tiptap/core 的 Node.create() API，
 * 通过 @tiptap/react 的 ReactNodeViewRenderer 提供 React 视图。
 *
 * 使用方式：
 *   import { GalleryNode, VideoNode, ... } from '@/components/editor/extensions';
 */

// ─── 图片画廊 ──────────────────────────────────────────────
export { GalleryNode } from './gallery-node';
export type { GalleryItem, GalleryLayout } from './gallery-node';

// ─── 视频嵌入 ──────────────────────────────────────────────
export { VideoNode } from './video-node';

// ─── 音频嵌入 ──────────────────────────────────────────────
export { AudioNode } from './audio-node';

// ─── 文件附件 ──────────────────────────────────────────────
export { FileAttachmentNode } from './file-attachment-node';

// ─── Iframe 嵌入 ──────────────────────────────────────────
export { IframeNode } from './iframe-node';

// ─── 多列布局 ──────────────────────────────────────────────
export { ColumnBlock, Column } from './columns-node';

// ─── KaTeX 数学公式 ────────────────────────────────────────
export { KatexInline, KatexBlock } from './katex-node';

// ─── Mermaid 图表 ──────────────────────────────────────────
export { MermaidNode } from './mermaid-node';

// ─── 联系表单 ──────────────────────────────────────────────
export { ContactFormNode } from './contact-form-node';
export type { FormField } from './contact-form-node';

// ─── 限制内容 ──────────────────────────────────────────────
export { RestrictedContentNode } from './restricted-content-node';
export type { RestrictionType } from './restricted-content-node';

// ─── 隐藏内容 ──────────────────────────────────────────────
export { HiddenContentNode } from './hidden-content-node';

// ─── 可折叠区块 ────────────────────────────────────────────
export { DetailsNode } from './details-node';

// ─── 所有扩展的集合（可直接展开到 Tiptap extensions 数组中） ──
import { GalleryNode } from './gallery-node';
import { VideoNode } from './video-node';
import { AudioNode } from './audio-node';
import { FileAttachmentNode } from './file-attachment-node';
import { IframeNode } from './iframe-node';
import { ColumnBlock, Column } from './columns-node';
import { KatexInline, KatexBlock } from './katex-node';
import { MermaidNode } from './mermaid-node';
import { ContactFormNode } from './contact-form-node';
import { RestrictedContentNode } from './restricted-content-node';
import { HiddenContentNode } from './hidden-content-node';
import { DetailsNode } from './details-node';

export const customExtensions = [
  GalleryNode,
  VideoNode,
  AudioNode,
  FileAttachmentNode,
  IframeNode,
  ColumnBlock,
  Column,
  KatexInline,
  KatexBlock,
  MermaidNode,
  ContactFormNode,
  RestrictedContentNode,
  HiddenContentNode,
  DetailsNode,
];
