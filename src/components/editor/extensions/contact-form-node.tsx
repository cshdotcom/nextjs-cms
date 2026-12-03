'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper } from '@tiptap/react';
import { useState } from 'react';
import { Mail, Trash2, Settings2, Plus, X, GripVertical } from 'lucide-react';

// ─── 表单字段类型 ──────────────────────────────────────────
export interface FormField {
  name: string;
  type: 'text' | 'email' | 'textarea' | 'number' | 'select' | 'checkbox';
  label: string;
  required: boolean;
  options?: string; // 用于 select 类型，逗号分隔
}

// ─── ContactFormNode Tiptap 扩展 ────────────────────────────
export const ContactFormNode = Node.create({
  name: 'contactForm',
  group: 'block',
  content: '',
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      fields: {
        default: [],
        parseHTML: (element) => {
          try {
            const data = element.getAttribute('data-fields');
            return data ? JSON.parse(data) : [];
          } catch {
            return [];
          }
        },
        renderHTML: (attributes) => ({
          'data-fields': JSON.stringify(attributes.fields ?? []),
        }),
      },
      submitText: {
        default: '提交',
        parseHTML: (element) => element.getAttribute('data-submit-text') || '提交',
        renderHTML: (attributes) => ({ 'data-submit-text': attributes.submitText ?? '提交' }),
      },
      recipientEmail: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-recipient-email') || '',
        renderHTML: (attributes) => ({ 'data-recipient-email': attributes.recipientEmail ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="contact-form"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'contact-form' }),
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(ContactFormNodeView);
  },

  addCommands() {
    return {
      insertContactForm:
        (attrs?: { fields?: FormField[]; submitText?: string; recipientEmail?: string }) =>
        ({ commands }) => {
          const defaultFields: FormField[] = [
            { name: 'name', type: 'text', label: '姓名', required: true },
            { name: 'email', type: 'email', label: '邮箱', required: true },
            { name: 'message', type: 'textarea', label: '留言', required: true },
          ];
          return commands.insertContent({
            type: this.name,
            attrs: {
              fields: attrs?.fields ?? defaultFields,
              submitText: attrs?.submitText ?? '提交',
              recipientEmail: attrs?.recipientEmail ?? '',
            },
          });
        },
    } as any;
  },
});

// ─── 字段类型选项 ──────────────────────────────────────────
const FIELD_TYPE_OPTIONS: { value: FormField['type']; label: string }[] = [
  { value: 'text', label: '文本' },
  { value: 'email', label: '邮箱' },
  { value: 'textarea', label: '多行文本' },
  { value: 'number', label: '数字' },
  { value: 'select', label: '下拉选择' },
  { value: 'checkbox', label: '复选框' },
];

// ─── 联系表单 React 视图 ───────────────────────────────────
function ContactFormNodeView({ node, updateAttributes, deleteNode }: any) {
  const fields: FormField[] = node.attrs.fields ?? [];
  const submitText: string = node.attrs.submitText ?? '提交';
  const recipientEmail: string = node.attrs.recipientEmail ?? '';
  const [editing, setEditing] = useState(fields.length === 0);

  /** 添加字段 */
  const addField = () => {
    const newField: FormField = {
      name: `field_${fields.length + 1}`,
      type: 'text',
      label: `字段 ${fields.length + 1}`,
      required: false,
    };
    updateAttributes({ fields: [...fields, newField] });
  };

  /** 删除字段 */
  const removeField = (index: number) => {
    const updated = fields.filter((_: FormField, i: number) => i !== index);
    updateAttributes({ fields: updated });
  };

  /** 更新字段属性 */
  const updateField = (index: number, key: keyof FormField, value: any) => {
    const updated = fields.map((f: FormField, i: number) =>
      i === index ? { ...f, [key]: value } : f
    );
    updateAttributes({ fields: updated });
  };

  /** 渲染单个字段的预览 */
  const renderFieldPreview = (field: FormField) => {
    const baseClass = 'w-full bg-zinc-800 border border-zinc-700 rounded-md px-3 py-1.5 text-sm text-zinc-300';
    switch (field.type) {
      case 'textarea':
        return <textarea className={`${baseClass} resize-none`} rows={2} placeholder={field.label} disabled />;
      case 'select':
        return (
          <select className={baseClass} disabled>
            <option>{field.label}</option>
            {field.options?.split(',').map((opt, i) => (
              <option key={i}>{opt.trim()}</option>
            ))}
          </select>
        );
      case 'checkbox':
        return (
          <label className="flex items-center gap-2 text-sm text-zinc-300">
            <input type="checkbox" className="accent-emerald-500" disabled />
            {field.label}
          </label>
        );
      default:
        return <input type={field.type} className={baseClass} placeholder={field.label} disabled />;
    }
  };

  return (
    <NodeViewWrapper className="contact-form-node my-4">
      {/* 工具栏 */}
      <div className="flex items-center gap-2 mb-2 px-1">
        <Mail className="h-3.5 w-3.5 text-zinc-500" />
        <span className="text-xs text-zinc-500">联系表单</span>
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors"
          title="编辑表单"
        >
          <Settings2 className="h-4 w-4" />
        </button>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除表单"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {/* 表单预览 */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-5">
        {!editing ? (
          <>
            {fields.map((field: FormField, index: number) => (
              <div key={index} className="mb-3">
                {field.type !== 'checkbox' && (
                  <label className="block text-sm text-zinc-300 mb-1">
                    {field.label}
                    {field.required && <span className="text-red-400 ml-0.5">*</span>}
                  </label>
                )}
                {renderFieldPreview(field)}
              </div>
            ))}
            <button className="mt-2 px-4 py-2 bg-emerald-500/20 text-emerald-400 rounded-md text-sm hover:bg-emerald-500/30 transition-colors">
              {submitText}
            </button>
            <div className="mt-2 text-[10px] text-zinc-600">
              仅预览 · 表单提交后数据将发送至 {recipientEmail || '（未设置收件邮箱）'}
            </div>
          </>
        ) : (
          /* 编辑模式 */
          <div className="space-y-3">
            {fields.map((field: FormField, index: number) => (
              <div
                key={index}
                className="p-3 bg-zinc-800/80 rounded-lg border border-zinc-700 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">字段 {index + 1}</span>
                  <button
                    onClick={() => removeField(index)}
                    className="p-0.5 text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-zinc-400 w-10">标签</label>
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(index, 'label', e.target.value)}
                      className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-200"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-zinc-400 w-10">名称</label>
                    <input
                      type="text"
                      value={field.name}
                      onChange={(e) => updateField(index, 'name', e.target.value)}
                      className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-200"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-zinc-400">类型</label>
                    <select
                      value={field.type}
                      onChange={(e) => updateField(index, 'type', e.target.value)}
                      className="bg-zinc-800 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-200"
                    >
                      {FIELD_TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-zinc-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={field.required}
                      onChange={(e) => updateField(index, 'required', e.target.checked)}
                      className="accent-emerald-500"
                    />
                    必填
                  </label>
                  {field.type === 'select' && (
                    <input
                      type="text"
                      value={field.options ?? ''}
                      onChange={(e) => updateField(index, 'options', e.target.value)}
                      placeholder="选项（逗号分隔）"
                      className="flex-1 bg-zinc-800 border border-zinc-600 rounded px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-500"
                    />
                  )}
                </div>
              </div>
            ))}

            {/* 添加字段 */}
            <button
              onClick={addField}
              className="flex items-center gap-1.5 w-full justify-center py-2 border border-dashed border-zinc-700 rounded-lg text-xs text-zinc-400 hover:text-emerald-400 hover:border-emerald-400/50 transition-colors"
            >
              <Plus className="h-3.5 w-3.5" /> 添加字段
            </button>

            {/* 表单设置 */}
            <div className="grid grid-cols-2 gap-2 pt-2">
              <div className="flex items-center gap-2">
                <label className="text-xs text-zinc-400 w-16">提交按钮</label>
                <input
                  type="text"
                  value={submitText}
                  onChange={(e) => updateAttributes({ submitText: e.target.value })}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-zinc-400 w-16">收件邮箱</label>
                <input
                  type="email"
                  value={recipientEmail}
                  onChange={(e) => updateAttributes({ recipientEmail: e.target.value })}
                  placeholder="收件邮箱"
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setEditing(false)}
                className="px-3 py-1.5 bg-emerald-500/20 text-emerald-400 rounded-md text-sm hover:bg-emerald-500/30 transition-colors"
              >
                完成编辑
              </button>
            </div>
          </div>
        )}
      </div>
    </NodeViewWrapper>
  );
}
