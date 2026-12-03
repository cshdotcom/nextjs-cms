'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { toast } from 'sonner';
import {
  Menu as MenuIcon, Plus, Trash2, Edit3, Loader2,
  ExternalLink, ChevronRight, ChevronDown, ChevronUp,
  ArrowUp, ArrowDown, FolderPlus
} from 'lucide-react';

interface MenuItemData {
  id: string;
  label: string;
  url: string;
  target: string;
  icon?: string;
  sortOrder: number;
  parentId?: string | null;
  children?: MenuItemData[];
}

interface MenuData {
  id: string;
  name: string;
  slug: string;
  items: MenuItemData[];
  createdAt: string;
}

interface EditingState {
  menuId: string;
  itemId: string;
  field: 'label' | 'url' | 'target';
  value: string;
}

export default function MenusPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [menus, setMenus] = useState<MenuData[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', slug: '' });
  const [submitting, setSubmitting] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [editingField, setEditingField] = useState<EditingState | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => { if (status === 'authenticated') fetchMenus(); }, [status]);

  const fetchMenus = useCallback(async () => {
    try {
      const res = await fetch('/api/menus');
      if (res.ok) setMenus(await res.json());
    } catch { toast.error('加载失败'); }
    finally { setLoading(false); }
  }, []);

  const handleSubmit = async () => {
    if (!form.name.trim()) { toast.error('菜单名称不能为空'); return; }
    setSubmitting(true);
    try {
      const slug = form.slug || form.name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '-').replace(/^-+|-+$/g, '');
      const url = editingId ? `/api/menus/${editingId}` : '/api/menus';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, slug, items: [] }) });
      if (res.ok) { toast.success(editingId ? '菜单已更新' : '菜单已创建'); setShowDialog(false); fetchMenus(); }
      else toast.error('操作失败');
    } catch { toast.error('操作失败'); }
    finally { setSubmitting(false); }
  };

  const deleteMenu = async (id: string) => {
    if (!confirm('确定删除此菜单？')) return;
    try {
      const res = await fetch(`/api/menus/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchMenus(); }
    } catch { toast.error('删除失败'); }
  };

  // Flatten items to get all items (including children) as a flat list with parentId info
  const flattenItems = (items: MenuItemData[], parentId: string | null = null): Array<MenuItemData & { _parentId: string | null }> => {
    const result: Array<MenuItemData & { _parentId: string | null }> = [];
    for (const item of items) {
      result.push({ ...item, _parentId: parentId });
      if (item.children && item.children.length > 0) {
        result.push(...flattenItems(item.children, item.id));
      }
    }
    return result;
  };

  const saveMenuItems = async (menuId: string, items: MenuItemData[]) => {
    setSaving(true);
    try {
      // Flatten the tree structure for the API
      const flatItems = flattenItems(items).map(({ _parentId, children, ...rest }) => ({
        label: rest.label,
        url: rest.url,
        target: rest.target,
        icon: rest.icon || null,
        sortOrder: rest.sortOrder,
        parentId: _parentId,
        children: children?.map(child => ({
          label: child.label,
          url: child.url,
          target: child.target,
          icon: child.icon || null,
          sortOrder: child.sortOrder,
        })),
      }));

      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: flatItems.filter(i => !i.parentId) }),
      });
      if (res.ok) { await fetchMenus(); return true; }
      else { toast.error('保存失败'); return false; }
    } catch { toast.error('保存失败'); return false; }
    finally { setSaving(false); }
  };

  const addMenuItem = async (menuId: string, parentId?: string) => {
    const menu = menus.find(m => m.id === menuId);
    if (!menu) return;

    if (parentId) {
      // Add sub-item to a specific parent
      const updatedItems = menu.items.map(item => {
        if (item.id === parentId) {
          const newChild: MenuItemData = {
            id: `temp-${Date.now()}`,
            label: '新子菜单项',
            url: '#',
            target: '_self',
            sortOrder: item.children?.length || 0,
            children: [],
          };
          return { ...item, children: [...(item.children || []), newChild] };
        }
        return item;
      });
      setMenus(menus.map(m => m.id === menuId ? { ...m, items: updatedItems } : m));

      // Save to server
      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menu.name,
          slug: menu.slug,
          items: updatedItems.map((item, idx) => ({
            label: item.label,
            url: item.url,
            target: item.target,
            icon: item.icon || null,
            sortOrder: idx,
            children: item.children?.map((child, cIdx) => ({
              label: child.label,
              url: child.url,
              target: child.target,
              icon: child.icon || null,
              sortOrder: cIdx,
              parentId: item.id,
            })),
          })),
        }),
      });
      if (res.ok) { fetchMenus(); toast.success('子菜单项已添加'); }
      else toast.error('添加失败');
    } else {
      // Add top-level item
      const newItem = { label: '新菜单项', url: '/', target: '_self', sortOrder: menu.items.length };
      const updatedItems = [...menu.items, { ...newItem, id: `temp-${Date.now()}`, children: [] }];
      setMenus(menus.map(m => m.id === menuId ? { ...m, items: updatedItems } : m));

      try {
        const res = await fetch(`/api/menus/${menuId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: menu.name,
            slug: menu.slug,
            items: updatedItems.map((item, idx) => ({
              label: item.label,
              url: item.url,
              target: item.target,
              icon: item.icon || null,
              sortOrder: idx,
              children: item.children?.map((child, cIdx) => ({
                label: child.label,
                url: child.url,
                target: child.target,
                icon: child.icon || null,
                sortOrder: cIdx,
              })),
            })),
          }),
        });
        if (res.ok) { fetchMenus(); toast.success('菜单项已添加'); }
        else toast.error('操作失败');
      } catch { toast.error('操作失败'); }
    }
  };

  const removeMenuItem = async (menuId: string, itemId: string) => {
    const menu = menus.find(m => m.id === menuId);
    if (!menu) return;

    const updatedItems = menu.items
      .filter(item => item.id !== itemId)
      .map(item => ({
        ...item,
        children: item.children?.filter(child => child.id !== itemId) || [],
      }));

    try {
      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menu.name,
          slug: menu.slug,
          items: updatedItems.map((item, idx) => ({
            label: item.label,
            url: item.url,
            target: item.target,
            icon: item.icon || null,
            sortOrder: idx,
            children: item.children?.map((child, cIdx) => ({
              label: child.label,
              url: child.url,
              target: child.target,
              icon: child.icon || null,
              sortOrder: cIdx,
            })),
          })),
        }),
      });
      if (res.ok) { fetchMenus(); toast.success('菜单项已删除'); }
    } catch { toast.error('操作失败'); }
  };

  const updateItemField = async (menuId: string, itemId: string, field: 'label' | 'url' | 'target', value: string) => {
    const menu = menus.find(m => m.id === menuId);
    if (!menu) return;

    const updatedItems = menu.items.map(item => {
      if (item.id === itemId) {
        return { ...item, [field]: value };
      }
      // Check children
      if (item.children) {
        return {
          ...item,
          children: item.children.map(child =>
            child.id === itemId ? { ...child, [field]: value } : child
          ),
        };
      }
      return item;
    });

    try {
      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menu.name,
          slug: menu.slug,
          items: updatedItems.map((item, idx) => ({
            label: item.label,
            url: item.url,
            target: item.target,
            icon: item.icon || null,
            sortOrder: idx,
            children: item.children?.map((child, cIdx) => ({
              label: child.label,
              url: child.url,
              target: child.target,
              icon: child.icon || null,
              sortOrder: cIdx,
            })),
          })),
        }),
      });
      if (res.ok) {
        setMenus(menus.map(m => m.id === menuId ? { ...m, items: updatedItems } : m));
      }
    } catch { toast.error('更新失败'); }
  };

  const moveItem = async (menuId: string, itemId: string, direction: 'up' | 'down') => {
    const menu = menus.find(m => m.id === menuId);
    if (!menu) return;

    const items = [...menu.items];
    const idx = items.findIndex(i => i.id === itemId);
    if (idx < 0) return;

    const newIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= items.length) return;

    // Swap
    [items[idx], items[newIdx]] = [items[newIdx], items[idx]];
    // Update sortOrder
    const updatedItems = items.map((item, i) => ({ ...item, sortOrder: i }));

    try {
      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menu.name,
          slug: menu.slug,
          items: updatedItems.map((item, i) => ({
            label: item.label,
            url: item.url,
            target: item.target,
            icon: item.icon || null,
            sortOrder: i,
            children: item.children?.map((child, cIdx) => ({
              label: child.label,
              url: child.url,
              target: child.target,
              icon: child.icon || null,
              sortOrder: cIdx,
            })),
          })),
        }),
      });
      if (res.ok) { fetchMenus(); toast.success(direction === 'up' ? '已上移' : '已下移'); }
    } catch { toast.error('移动失败'); }
  };

  const moveChildItem = async (menuId: string, parentId: string, childId: string, direction: 'up' | 'down') => {
    const menu = menus.find(m => m.id === menuId);
    if (!menu) return;

    const updatedItems = menu.items.map(item => {
      if (item.id === parentId && item.children) {
        const children = [...item.children];
        const idx = children.findIndex(c => c.id === childId);
        if (idx < 0) return item;
        const newIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (newIdx < 0 || newIdx >= children.length) return item;
        [children[idx], children[newIdx]] = [children[newIdx], children[idx]];
        return { ...item, children: children.map((c, i) => ({ ...c, sortOrder: i })) };
      }
      return item;
    });

    try {
      const res = await fetch(`/api/menus/${menuId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: menu.name,
          slug: menu.slug,
          items: updatedItems.map((item, i) => ({
            label: item.label,
            url: item.url,
            target: item.target,
            icon: item.icon || null,
            sortOrder: i,
            children: item.children?.map((child, cIdx) => ({
              label: child.label,
              url: child.url,
              target: child.target,
              icon: child.icon || null,
              sortOrder: cIdx,
            })),
          })),
        }),
      });
      if (res.ok) { fetchMenus(); toast.success(direction === 'up' ? '已上移' : '已下移'); }
    } catch { toast.error('移动失败'); }
  };

  // Inline edit handler
  const startEditing = (menuId: string, itemId: string, field: 'label' | 'url' | 'target', currentValue: string) => {
    setEditingField({ menuId, itemId, field, value: currentValue });
  };

  const commitEdit = async () => {
    if (!editingField) return;
    const { menuId, itemId, field, value } = editingField;
    setEditingField(null);
    await updateItemField(menuId, itemId, field, value);
  };

  const cancelEdit = () => {
    setEditingField(null);
  };

  // Render an editable field
  const EditableField = ({
    menuId, itemId, field, value, className = ''
  }: {
    menuId: string; itemId: string; field: 'label' | 'url' | 'target'; value: string; className?: string;
  }) => {
    const isEditing = editingField?.menuId === menuId && editingField?.itemId === itemId && editingField?.field === field;

    if (isEditing) {
      return (
        <Input
          autoFocus
          value={editingField!.value}
          onChange={e => setEditingField({ ...editingField!, value: e.target.value })}
          onBlur={commitEdit}
          onKeyDown={e => {
            if (e.key === 'Enter') commitEdit();
            if (e.key === 'Escape') cancelEdit();
          }}
          className="h-6 text-sm bg-zinc-700 border-zinc-600 text-white px-1.5 py-0"
        />
      );
    }

    return (
      <span
        className={`cursor-pointer hover:text-emerald-400 transition-colors ${className}`}
        onDoubleClick={() => startEditing(menuId, itemId, field, value)}
        title="双击编辑"
      >
        {value || '(空)'}
      </span>
    );
  };

  if (status === 'loading' || loading) {
    return <div className="min-h-screen bg-zinc-950 flex items-center justify-center"><div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" /></div>;
  }

  return (
    <AdminLayoutInner activeItem="menus">
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">菜单管理</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">管理网站导航菜单 · 双击文字可编辑</p>
        </div>
        <div className="flex items-center gap-2">
          {saving && <span className="text-xs text-zinc-500 flex items-center gap-1"><Loader2 className="h-3 w-3 animate-spin" />保存中...</span>}
          <Button onClick={() => { setEditingId(null); setForm({ name: '', slug: '' }); setShowDialog(true); }} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm">
            <Plus className="h-4 w-4" />新建菜单
          </Button>
        </div>
      </div>

      <div className="p-4 md:p-8 max-w-3xl">
        {menus.length === 0 ? (
          <div className="text-center py-16 text-zinc-500">
            <MenuIcon className="h-12 w-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">暂无菜单</p>
            <p className="text-sm">点击"新建菜单"开始创建</p>
          </div>
        ) : menus.map(menu => (
          <Card key={menu.id} className="bg-zinc-900 border-zinc-800 mb-4">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setExpandedMenu(expandedMenu === menu.id ? null : menu.id)}>
                  <ChevronRight className={`h-4 w-4 text-zinc-400 transition-transform ${expandedMenu === menu.id ? 'rotate-90' : ''}`} />
                  <MenuIcon className="h-4 w-4 text-emerald-400" />
                  <span className="font-medium">{menu.name}</span>
                  <span className="text-xs text-zinc-500">/{menu.slug}</span>
                  <span className="text-xs text-zinc-600">({menu.items.length} 项)</span>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => addMenuItem(menu.id)} className="text-emerald-400 h-7 text-xs gap-1"><Plus className="h-3 w-3" />添加项</Button>
                  <Button variant="ghost" size="sm" onClick={() => { setEditingId(menu.id); setForm({ name: menu.name, slug: menu.slug }); setShowDialog(true); }} className="text-zinc-400 h-7 w-7 p-0"><Edit3 className="h-3.5 w-3.5" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => deleteMenu(menu.id)} className="text-zinc-400 hover:text-red-400 h-7 w-7 p-0"><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>

              {(expandedMenu === menu.id || menu.items.length > 0) && (
                <div className="ml-4 space-y-1 border-l-2 border-zinc-800 pl-3">
                  {menu.items.map((item, idx) => (
                    <div key={item.id || idx}>
                      {/* Parent Item */}
                      <div className="flex items-center gap-1.5 p-2 rounded-lg bg-zinc-800/50 hover:bg-zinc-800 transition-colors group">
                        <div className="flex flex-col gap-0.5 shrink-0">
                          <button
                            onClick={() => moveItem(menu.id, item.id, 'up')}
                            disabled={idx === 0}
                            className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ChevronUp className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => moveItem(menu.id, item.id, 'down')}
                            disabled={idx === menu.items.length - 1}
                            className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ChevronDown className="h-3 w-3" />
                          </button>
                        </div>

                        <ExternalLink className="h-3 w-3 text-zinc-500 shrink-0" />

                        <EditableField
                          menuId={menu.id}
                          itemId={item.id}
                          field="label"
                          value={item.label}
                          className="text-sm flex-1 min-w-0"
                        />

                        <EditableField
                          menuId={menu.id}
                          itemId={item.id}
                          field="url"
                          value={item.url}
                          className="text-xs text-zinc-500 truncate max-w-[150px]"
                        />

                        {item.target === '_blank' && (
                          <span className="text-[10px] text-zinc-600 bg-zinc-700/50 px-1 rounded">新窗口</span>
                        )}

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => addMenuItem(menu.id, item.id)}
                          className="text-zinc-500 hover:text-emerald-400 h-6 text-[10px] gap-0.5 px-1.5 opacity-0 group-hover:opacity-100"
                          title="添加子菜单项"
                        >
                          <FolderPlus className="h-3 w-3" />子项
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            const newTarget = item.target === '_self' ? '_blank' : '_self';
                            updateItemField(menu.id, item.id, 'target', newTarget);
                          }}
                          className="text-zinc-500 hover:text-amber-400 h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                          title={item.target === '_self' ? '改为新窗口打开' : '改为当前窗口打开'}
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeMenuItem(menu.id, item.id)}
                          className="text-zinc-500 hover:text-red-400 h-6 w-6 p-0 opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>

                      {/* Children (sub-items) */}
                      {item.children && item.children.length > 0 && (
                        <div className="ml-6 mt-1 space-y-1 border-l-2 border-zinc-700/50 pl-3">
                          {item.children.map((child, childIdx) => (
                            <div key={child.id || childIdx} className="flex items-center gap-1.5 p-1.5 rounded-lg bg-zinc-800/30 hover:bg-zinc-800/60 transition-colors group">
                              <div className="flex flex-col gap-0.5 shrink-0">
                                <button
                                  onClick={() => moveChildItem(menu.id, item.id, child.id, 'up')}
                                  disabled={childIdx === 0}
                                  className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <ChevronUp className="h-2.5 w-2.5" />
                                </button>
                                <button
                                  onClick={() => moveChildItem(menu.id, item.id, child.id, 'down')}
                                  disabled={childIdx === item.children!.length - 1}
                                  className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed"
                                >
                                  <ChevronDown className="h-2.5 w-2.5" />
                                </button>
                              </div>

                              <span className="text-zinc-600 text-[10px] shrink-0">↳</span>

                              <EditableField
                                menuId={menu.id}
                                itemId={child.id}
                                field="label"
                                value={child.label}
                                className="text-xs flex-1 min-w-0"
                              />

                              <EditableField
                                menuId={menu.id}
                                itemId={child.id}
                                field="url"
                                value={child.url}
                                className="text-[11px] text-zinc-500 truncate max-w-[120px]"
                              />

                              {child.target === '_blank' && (
                                <span className="text-[9px] text-zinc-600 bg-zinc-700/50 px-1 rounded">新窗口</span>
                              )}

                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeMenuItem(menu.id, child.id)}
                                className="text-zinc-500 hover:text-red-400 h-5 w-5 p-0 opacity-0 group-hover:opacity-100"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {menu.items.length === 0 && <p className="text-xs text-zinc-600 py-2">暂无菜单项，点击"添加项"开始</p>}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <DialogHeader><DialogTitle>{editingId ? '编辑菜单' : '新建菜单'}</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-4">
            <div>
              <Label className="text-zinc-300">菜单名称 *</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="例如：主导航" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <div>
              <Label className="text-zinc-300">标识 (slug)</Label>
              <Input value={form.slug} onChange={e => setForm({ ...form, slug: e.target.value })} placeholder="例如：main-nav" className="bg-zinc-800 border-zinc-700 text-white mt-1.5" />
            </div>
            <Button onClick={handleSubmit} disabled={submitting || !form.name.trim()} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
              {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : null}
              {editingId ? '保存修改' : '创建菜单'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </AdminLayoutInner>
  );
}
