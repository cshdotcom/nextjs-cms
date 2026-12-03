'use client';

import { Node, mergeAttributes } from '@tiptap/core';
import { ReactNodeViewRenderer, NodeViewWrapper, NodeViewContent } from '@tiptap/react';
import { useState } from 'react';
import { Lock, Trash2, Settings2, Shield, KeyRound, UserCheck } from 'lucide-react';

// ─── 限制类型 ──────────────────────────────────────────────
export type RestrictionType = 'login' | 'password' | 'role';

// ─── RestrictedContentNode Tiptap 扩展 ──────────────────────
// 包裹仅登录用户可见的内容
export const RestrictedContentNode = Node.create({
  name: 'restrictedContent',
  group: 'block',
  content: 'block+',              // 允许包含任意块级内容
  draggable: true,
  selectable: true,
  inline: false,

  addAttributes() {
    return {
      restrictionType: {
        default: 'login',
        parseHTML: (element) => element.getAttribute('data-restriction-type') || 'login',
        renderHTML: (attributes) => ({
          'data-restriction-type': attributes.restrictionType ?? 'login',
        }),
      },
      password: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-password') || '',
        renderHTML: (attributes) => ({ 'data-password': attributes.password ?? '' }),
      },
      roles: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-roles') || '',
        renderHTML: (attributes) => ({ 'data-roles': attributes.roles ?? '' }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="restricted-content"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      mergeAttributes(HTMLAttributes, { 'data-type': 'restricted-content' }),
      0,
    ];
  },

  addNodeView() {
    return ReactNodeViewRenderer(RestrictedContentView);
  },

  addCommands() {
    return {
      insertRestrictedContent:
        (attrs?: { restrictionType?: RestrictionType; password?: string; roles?: string }) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs: {
              restrictionType: attrs?.restrictionType ?? 'login',
              password: attrs?.password ?? '',
              roles: attrs?.roles ?? '',
            },
            content: [{ type: 'paragraph' }],
          });
        },
    } as any;
  },
});

// ─── 限制内容 React 视图 ───────────────────────────────────
function RestrictedContentView({ node, updateAttributes, deleteNode }: any) {
  const restrictionType: RestrictionType = node.attrs.restrictionType ?? 'login';
  const password: string = node.attrs.password ?? '';
  const roles: string = node.attrs.roles ?? '';
  const [editing, setEditing] = useState(false);

  /** 限制类型标签信息 */
  const typeInfo: Record<RestrictionType, { icon: any; label: string; color: string }> = {
    login: { icon: UserCheck, label: '需登录查看', color: 'text-blue-400' },
    password: { icon: KeyRound, label: '需密码查看', color: 'text-amber-400' },
    role: { icon: Shield, label: '特定角色查看', color: 'text-purple-400' },
  };

  const info = typeInfo[restrictionType];
  const IconComp = info.icon;

  return (
    <NodeViewWrapper className="restricted-content-node my-4">
      {/* 限制标识头部 */}
      <div className="flex items-center gap-2 px-3 py-2 bg-zinc-800/70 rounded-t-lg border border-zinc-700 border-b-0">
        <Lock className="h-4 w-4 text-zinc-400" />
        <span className={`text-xs font-medium ${info.color}`}>
          <IconComp className="h-3.5 w-3.5 inline mr-1" />
          {info.label}
        </span>
        {restrictionType === 'password' && password && (
          <span className="text-[10px] text-zinc-500">（已设置密码）</span>
        )}
        {restrictionType === 'role' && roles && (
          <span className="text-[10px] text-zinc-500">角色: {roles}</span>
        )}
        <button
          onClick={() => setEditing(!editing)}
          className="p-1 text-zinc-400 hover:text-emerald-400 transition-colors ml-1"
          title="设置"
        >
          <Settings2 className="h-3.5 w-3.5" />
        </button>
        <button
          onClick={deleteNode}
          className="ml-auto p-1 text-zinc-500 hover:text-red-400 transition-colors"
          title="删除限制块"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 限制设置面板 */}
      {editing && (
        <div className="px-3 py-3 bg-zinc-800/50 border-x border-zinc-700 space-y-2">
          <div className="flex items-center gap-2">
            <label className="text-xs text-zinc-400 w-16">限制类型</label>
            <div className="flex items-center gap-1">
              {([
                { value: 'login', label: '需登录' },
                { value: 'password', label: '需密码' },
                { value: 'role', label: '按角色' },
              ] as { value: RestrictionType; label: string }[]).map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => updateAttributes({ restrictionType: opt.value })}
                  className={`px-2 py-0.5 text-xs rounded transition-colors ${
                    restrictionType === opt.value
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-zinc-700 text-zinc-400 hover:text-zinc-300'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
          {restrictionType === 'password' && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400 w-16">访问密码</label>
              <input
                type="text"
                value={password}
                onChange={(e) => updateAttributes({ password: e.target.value })}
                placeholder="设置访问密码"
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-500"
              />
            </div>
          )}
          {restrictionType === 'role' && (
            <div className="flex items-center gap-2">
              <label className="text-xs text-zinc-400 w-16">允许角色</label>
              <input
                type="text"
                value={roles}
                onChange={(e) => updateAttributes({ roles: e.target.value })}
                placeholder="角色名称，逗号分隔（如 admin, editor）"
                className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200 placeholder:text-zinc-500"
              />
            </div>
          )}
        </div>
      )}

      {/* 受限内容区域 */}
      <div className="border border-zinc-700 border-t-0 rounded-b-lg bg-zinc-900/30 p-4 relative">
        <div className="absolute top-2 right-2 text-[9px] text-zinc-600">受限制内容区域</div>
        <NodeViewContent className="restricted-content-inner" />
      </div>
    </NodeViewWrapper>
  );
}
