import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Image from '@tiptap/extension-image';
import Link from '@tiptap/extension-link';
import { Table } from '@tiptap/extension-table';
import { TableRow } from '@tiptap/extension-table-row';
import { TableCell } from '@tiptap/extension-table-cell';
import { TableHeader } from '@tiptap/extension-table-header';
import CodeBlockLowlight from '@tiptap/extension-code-block-lowlight';
import Underline from '@tiptap/extension-underline';
import TextAlign from '@tiptap/extension-text-align';
import Highlight from '@tiptap/extension-highlight';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import Youtube from '@tiptap/extension-youtube';
import CharacterCount from '@tiptap/extension-character-count';
import { TextStyle, TextStyleKit } from '@tiptap/extension-text-style';
import { createLowlight, common } from 'lowlight';

// Custom WordPress Plus block extensions
import {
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
} from './extensions';

export const lowlight = createLowlight(common);

export const defaultExtensions = [
  StarterKit.configure({
    codeBlock: false,
    heading: {
      levels: [1, 2, 3, 4, 5, 6],
    },
  }),
  Placeholder.configure({
    placeholder: '输入内容，或按 / 打开命令菜单...',
  }),
  Image.configure({
    inline: false,
    allowBase64: true,
    HTMLAttributes: {
      class: 'editor-image',
    },
  }),
  Link.configure({
    openOnClick: false,
    autolink: true,
    HTMLAttributes: {
      class: 'editor-link',
      rel: 'noopener noreferrer nofollow',
      target: '_blank',
    },
  }),
  Table.configure({
    resizable: true,
    HTMLAttributes: {
      class: 'editor-table',
    },
  }),
  TableRow,
  TableCell,
  TableHeader,
  CodeBlockLowlight.configure({
    lowlight,
    HTMLAttributes: {
      class: 'editor-code-block',
    },
  }),
  Underline,
  TextAlign.configure({
    types: ['heading', 'paragraph'],
  }),
  Highlight.configure({
    multicolor: true,
    HTMLAttributes: {
      class: 'editor-highlight',
    },
  }),
  TaskList,
  TaskItem.configure({
    nested: true,
  }),
  Superscript,
  Subscript,
  Youtube.configure({
    nocookie: true,
    HTMLAttributes: {
      class: 'editor-youtube',
    },
  }),
  CharacterCount,
  TextStyleKit,

  // ─── WordPress Plus 自定义区块扩展 ─────────────────────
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
