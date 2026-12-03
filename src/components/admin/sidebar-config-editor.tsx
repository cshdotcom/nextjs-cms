'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Trash2, Plus, ArrowUp, ArrowDown } from 'lucide-react';

interface SidebarWidget {
  type: string;
  title: string;
  enabled: boolean;
  order: number;
  config?: Record<string, string>;
}

const WIDGET_TYPES = [
  { type: 'user_center', label: '用户中心', description: '登录/注册入口和用户快捷操作' },
  { type: 'search', label: '搜索', description: '文章搜索框' },
  { type: 'recent_articles', label: '最新文章', description: '最近发布的文章列表' },
  { type: 'categories', label: '分类', description: '文章分类列表' },
  { type: 'tags', label: '标签', description: '标签云' },
  { type: 'friend_links', label: '友情链接', description: '友链列表' },
  { type: 'custom_html', label: '自定义HTML', description: '自定义HTML内容' },
];

interface SidebarConfigEditorProps {
  value: string;
  onChange: (val: string) => void;
}

function parseWidgets(value: string): SidebarWidget[] {
  if (value) {
    try {
      const parsed = JSON.parse(value);
      if (parsed.widgets && Array.isArray(parsed.widgets)) {
        return parsed.widgets;
      }
    } catch {
      // Fall through to default
    }
  }
  return getDefaultWidgets();
}

export function SidebarConfigEditor({ value, onChange }: SidebarConfigEditorProps) {
  const [widgets, setWidgets] = useState<SidebarWidget[]>(() => parseWidgets(value));

  const updateWidgets = (newWidgets: SidebarWidget[]) => {
    setWidgets(newWidgets);
    onChange(JSON.stringify({ widgets: newWidgets }));
  };

  const toggleWidget = (idx: number) => {
    const newWidgets = [...widgets];
    newWidgets[idx] = { ...newWidgets[idx], enabled: !newWidgets[idx].enabled };
    updateWidgets(newWidgets);
  };

  const moveWidget = (idx: number, direction: 'up' | 'down') => {
    if (direction === 'up' && idx <= 0) return;
    if (direction === 'down' && idx >= widgets.length - 1) return;
    const newWidgets = [...widgets];
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    [newWidgets[idx], newWidgets[swapIdx]] = [newWidgets[swapIdx], newWidgets[idx]];
    newWidgets.forEach((w, i) => { w.order = i; });
    updateWidgets(newWidgets);
  };

  const removeWidget = (idx: number) => {
    const newWidgets = widgets.filter((_, i) => i !== idx);
    newWidgets.forEach((w, i) => { w.order = i; });
    updateWidgets(newWidgets);
  };

  const addWidget = (type: string) => {
    const widgetDef = WIDGET_TYPES.find(w => w.type === type);
    if (!widgetDef) return;
    const newWidget: SidebarWidget = {
      type,
      title: widgetDef.label,
      enabled: true,
      order: widgets.length,
      config: type === 'custom_html' ? { html: '<p>自定义内容</p>' } : undefined,
    };
    updateWidgets([...widgets, newWidget]);
  };

  const updateWidgetTitle = (idx: number, title: string) => {
    const newWidgets = [...widgets];
    newWidgets[idx] = { ...newWidgets[idx], title };
    updateWidgets(newWidgets);
  };

  const updateWidgetConfig = (idx: number, key: string, val: string) => {
    const newWidgets = [...widgets];
    newWidgets[idx] = { ...newWidgets[idx], config: { ...(newWidgets[idx].config || {}), [key]: val } };
    updateWidgets(newWidgets);
  };

  const getWidgetLabel = (type: string) => {
    return WIDGET_TYPES.find(w => w.type === type)?.label || type;
  };

  const existingTypes = widgets.map(w => w.type);
  const availableTypes = WIDGET_TYPES.filter(w => !existingTypes.includes(w.type) || w.type === 'custom_html');

  return (
    <div className="space-y-3">
      {/* Widget list */}
      <div className="space-y-2">
        {widgets.map((widget, idx) => {
          const widgetDef = WIDGET_TYPES.find(w => w.type === widget.type);
          return (
            <div
              key={`${widget.type}-${idx}`}
              className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                widget.enabled ? 'bg-zinc-800/50 border-zinc-700' : 'bg-zinc-900/50 border-zinc-800 opacity-60'
              }`}
            >
              {/* Move controls */}
              <div className="flex flex-col gap-0.5 shrink-0">
                <button
                  onClick={() => moveWidget(idx, 'up')}
                  disabled={idx === 0}
                  className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => moveWidget(idx, 'down')}
                  disabled={idx === widgets.length - 1}
                  className="text-zinc-600 hover:text-emerald-400 disabled:opacity-30"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* Widget info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px] border-zinc-700 text-zinc-300 shrink-0">
                    {getWidgetLabel(widget.type)}
                  </Badge>
                  <Input
                    value={widget.title}
                    onChange={(e) => updateWidgetTitle(idx, e.target.value)}
                    className="h-6 bg-zinc-800 border-zinc-700 text-white text-xs py-0 px-2"
                    placeholder="小组件标题"
                  />
                </div>
                {widgetDef && (
                  <p className="text-[10px] text-zinc-600 mt-1">{widgetDef.description}</p>
                )}
                {/* Custom HTML config */}
                {widget.type === 'custom_html' && (
                  <textarea
                    value={widget.config?.html || ''}
                    onChange={(e) => updateWidgetConfig(idx, 'html', e.target.value)}
                    placeholder="自定义HTML内容"
                    rows={2}
                    className="w-full mt-2 bg-zinc-800 border border-zinc-700 text-white text-xs p-2 rounded font-mono"
                  />
                )}
              </div>

              {/* Toggle and delete */}
              <div className="flex items-center gap-2 shrink-0">
                <Switch
                  checked={widget.enabled}
                  onCheckedChange={() => toggleWidget(idx)}
                  className="data-[state=checked]:bg-emerald-600"
                />
                <button
                  onClick={() => removeWidget(idx)}
                  className="text-zinc-600 hover:text-red-400 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add widget */}
      {availableTypes.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800">
          <span className="text-xs text-zinc-500 flex items-center gap-1 mr-1">添加组件:</span>
          {availableTypes.map(wt => (
            <Button
              key={wt.type}
              variant="outline"
              size="sm"
              onClick={() => addWidget(wt.type)}
              className="text-xs border-zinc-700 text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/30 h-7"
            >
              <Plus className="h-3 w-3 mr-1" />
              {wt.label}
            </Button>
          ))}
        </div>
      )}

      {widgets.length === 0 && (
        <div className="text-center py-6 text-zinc-500 text-sm">
          暂无侧边栏组件，点击上方按钮添加
        </div>
      )}
    </div>
  );
}

function getDefaultWidgets(): SidebarWidget[] {
  return [
    { type: 'user_center', title: '用户中心', enabled: true, order: 0 },
    { type: 'search', title: '搜索', enabled: true, order: 1 },
    { type: 'recent_articles', title: '最新文章', enabled: true, order: 2 },
    { type: 'categories', title: '分类', enabled: true, order: 3 },
    { type: 'tags', title: '标签', enabled: true, order: 4 },
  ];
}
