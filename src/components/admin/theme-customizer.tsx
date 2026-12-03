'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { Save, Loader2, RotateCcw, Palette, Type, Layout, Monitor, Code, Eye, EyeOff } from 'lucide-react';

interface ThemeCustomizerProps {
  themeId: string;
  themeName: string;
  initialConfig: string | null;
  onClose: () => void;
  onSaved: () => void;
}

interface ThemeConfig {
  primaryColor: string;
  accentColor: string;
  fontHeading: string;
  fontBody: string;
  sidebarPosition: string;
  contentWidth: string;
  headerStyle: string;
  borderRadius: number;
  darkMode: string;
  customCss: string;
}

const DEFAULT_CONFIG: ThemeConfig = {
  primaryColor: '#10b981',
  accentColor: '#f59e0b',
  fontHeading: 'sans-serif',
  fontBody: 'sans-serif',
  sidebarPosition: 'right',
  contentWidth: '1200px',
  headerStyle: 'fixed',
  borderRadius: 8,
  darkMode: 'auto',
  customCss: '',
};

export function ThemeCustomizer({ themeId, themeName, initialConfig, onClose, onSaved }: ThemeCustomizerProps) {
  const [config, setConfig] = useState<ThemeConfig>(DEFAULT_CONFIG);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('colors');
  const [showPreview, setShowPreview] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (initialConfig) {
      try {
        const parsed = JSON.parse(initialConfig);
        setConfig({ ...DEFAULT_CONFIG, ...parsed });
      } catch {
        setConfig(DEFAULT_CONFIG);
      }
    }
  }, [initialConfig]);

  // Inject CSS variables into the preview iframe whenever config changes
  useEffect(() => {
    if (!showPreview || !iframeRef.current) return;

    const tryInject = () => {
      try {
        const iframeDoc = iframeRef.current?.contentDocument;
        if (iframeDoc) {
          const cssVars = [
            `--primary-color: ${config.primaryColor}`,
            `--accent-color: ${config.accentColor}`,
            `--font-heading: ${config.fontHeading}`,
            `--font-body: ${config.fontBody}`,
            `--content-width: ${config.contentWidth}`,
            `--border-radius: ${config.borderRadius}px`,
            `--sidebar-position: ${config.sidebarPosition}`,
            `--header-style: ${config.headerStyle}`,
            `--site-primary: ${config.primaryColor}`,
          ].join('; ');

          let styleEl = iframeDoc.getElementById('theme-preview-override');
          if (!styleEl) {
            styleEl = iframeDoc.createElement('style');
            styleEl.id = 'theme-preview-override';
            iframeDoc.head.appendChild(styleEl);
          }
          styleEl.textContent = `:root { ${cssVars} } ${config.customCss || ''}`;
        }
      } catch {
        // Cross-origin restriction
      }
    };

    // Small delay to ensure iframe is loaded
    const timer = setTimeout(tryInject, 200);
    return () => clearTimeout(timer);
  }, [config, showPreview]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch(`/api/themes/${themeId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ config }),
      });
      if (res.ok) {
        // Also update the site config to sync theme settings
        const syncRes = await fetch('/api/site-config', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            configs: {
              theme_primary_color: config.primaryColor,
              theme_dark_mode: config.darkMode,
              theme_custom_css: config.customCss,
              theme_font_family: config.fontBody,
              theme_border_radius: `${config.borderRadius / 16}rem`,
            },
          }),
        });
        if (syncRes.ok) {
          toast.success('主题配置已保存并应用到网站');
        } else {
          toast.success('主题配置已保存（站点配置同步失败）');
        }
        onSaved();
      } else {
        toast.error('保存失败');
      }
    } catch {
      toast.error('保存失败');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    setConfig(DEFAULT_CONFIG);
  };

  const updateConfig = (key: keyof ThemeConfig, value: string | number) => {
    setConfig(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-zinc-800 border border-zinc-700 w-full justify-start flex-wrap h-auto gap-1 p-1">
          <TabsTrigger value="colors" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs">
            <Palette className="h-3.5 w-3.5" /> 颜色
          </TabsTrigger>
          <TabsTrigger value="typography" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs">
            <Type className="h-3.5 w-3.5" /> 字体
          </TabsTrigger>
          <TabsTrigger value="layout" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs">
            <Layout className="h-3.5 w-3.5" /> 布局
          </TabsTrigger>
          <TabsTrigger value="advanced" className="gap-1.5 data-[state=active]:bg-emerald-500/10 data-[state=active]:text-emerald-400 text-xs">
            <Code className="h-3.5 w-3.5" /> 高级
          </TabsTrigger>
          <div className="ml-auto">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="gap-1 text-zinc-400 hover:text-emerald-400 text-xs h-7"
            >
              {showPreview ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {showPreview ? '隐藏预览' : '显示预览'}
            </Button>
          </div>
        </TabsList>

        <div className={showPreview ? 'grid grid-cols-1 lg:grid-cols-2 gap-4' : ''}>
          <div>
            {/* Colors Tab */}
            <TabsContent value="colors" className="space-y-4 pt-3">
              <div className="space-y-4">
                <div>
                  <Label className="text-zinc-300 text-sm">主题色</Label>
                  <div className="flex items-center gap-3 mt-1.5">
                    <input
                      type="color"
                      value={config.primaryColor}
                      onChange={(e) => updateConfig('primaryColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <Input
                      value={config.primaryColor}
                      onChange={(e) => updateConfig('primaryColor', e.target.value)}
                      className="bg-zinc-800 border-zinc-700 text-white flex-1"
                    />
                  </div>
                </div>
                <div>
                  <Label className="text-zinc-300 text-sm">强调色</Label>
                  <div className="flex items-center gap-3 mt-1.5">
                    <input
                      type="color"
                      value={config.accentColor}
                      onChange={(e) => updateConfig('accentColor', e.target.value)}
                      className="w-10 h-10 rounded-lg border border-zinc-700 bg-transparent cursor-pointer"
                    />
                    <Input
                      value={config.accentColor}
                      onChange={(e) => updateConfig('accentColor', e.target.value)}
                      className="bg-zinc-800 border-zinc-700 text-white flex-1"
                    />
                  </div>
                </div>
                {/* Color presets */}
                <div>
                  <Label className="text-zinc-300 text-sm">快速配色</Label>
                  <div className="grid grid-cols-4 gap-2 mt-1.5">
                    {[
                      { name: '翡翠绿', primary: '#10b981', accent: '#f59e0b' },
                      { name: '海洋蓝', primary: '#0ea5e9', accent: '#f97316' },
                      { name: '玫瑰红', primary: '#f43f5e', accent: '#a855f7' },
                      { name: '紫罗兰', primary: '#8b5cf6', accent: '#06b6d4' },
                      { name: '琥珀色', primary: '#f59e0b', accent: '#10b981' },
                      { name: '青色', primary: '#06b6d4', accent: '#ec4899' },
                      { name: '石板灰', primary: '#64748b', accent: '#22c55e' },
                      { name: '深红色', primary: '#dc2626', accent: '#fbbf24' },
                    ].map(preset => (
                      <button
                        key={preset.name}
                        onClick={() => {
                          updateConfig('primaryColor', preset.primary);
                          updateConfig('accentColor', preset.accent);
                        }}
                        className="flex items-center gap-1.5 p-2 rounded-lg border border-zinc-700 hover:border-zinc-600 transition-colors text-left"
                      >
                        <div className="flex -space-x-1">
                          <div className="w-4 h-4 rounded-full border border-zinc-600" style={{ backgroundColor: preset.primary }} />
                          <div className="w-4 h-4 rounded-full border border-zinc-600" style={{ backgroundColor: preset.accent }} />
                        </div>
                        <span className="text-[10px] text-zinc-400">{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Typography Tab */}
            <TabsContent value="typography" className="space-y-4 pt-3">
              <div>
                <Label className="text-zinc-300 text-sm">标题字体</Label>
                <Select value={config.fontHeading} onValueChange={(v) => updateConfig('fontHeading', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="sans-serif">无衬线 (Sans-serif)</SelectItem>
                    <SelectItem value="serif">衬线 (Serif)</SelectItem>
                    <SelectItem value="monospace">等宽 (Monospace)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">正文字体</Label>
                <Select value={config.fontBody} onValueChange={(v) => updateConfig('fontBody', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="sans-serif">无衬线 (Sans-serif)</SelectItem>
                    <SelectItem value="serif">衬线 (Serif)</SelectItem>
                    <SelectItem value="monospace">等宽 (Monospace)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {/* Font preview */}
              <div className="p-4 rounded-lg bg-zinc-800/50 border border-zinc-800">
                <p className="text-xs text-zinc-500 mb-2">字体预览</p>
                <h4 style={{ fontFamily: config.fontHeading }} className="text-xl font-bold text-white mb-2">标题文字预览 Heading</h4>
                <p style={{ fontFamily: config.fontBody }} className="text-sm text-zinc-300">正文文字预览，Body text preview. 这是一段用于展示字体效果的示例文字。</p>
              </div>
            </TabsContent>

            {/* Layout Tab */}
            <TabsContent value="layout" className="space-y-4 pt-3">
              <div>
                <Label className="text-zinc-300 text-sm">侧边栏位置</Label>
                <Select value={config.sidebarPosition} onValueChange={(v) => updateConfig('sidebarPosition', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="right">右侧</SelectItem>
                    <SelectItem value="left">左侧</SelectItem>
                    <SelectItem value="none">不显示</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">内容宽度</Label>
                <Select value={config.contentWidth} onValueChange={(v) => updateConfig('contentWidth', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="960px">960px (窄)</SelectItem>
                    <SelectItem value="1080px">1080px (中等)</SelectItem>
                    <SelectItem value="1200px">1200px (标准)</SelectItem>
                    <SelectItem value="1400px">1400px (宽)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">头部样式</Label>
                <Select value={config.headerStyle} onValueChange={(v) => updateConfig('headerStyle', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="fixed">固定头部</SelectItem>
                    <SelectItem value="static">静态头部</SelectItem>
                    <SelectItem value="transparent">透明头部</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">圆角大小: {config.borderRadius}px</Label>
                <input
                  type="range"
                  min="0"
                  max="24"
                  value={config.borderRadius}
                  onChange={(e) => updateConfig('borderRadius', Number(e.target.value))}
                  className="w-full mt-1.5 accent-emerald-500"
                />
                <div className="flex justify-between text-xs text-zinc-500 mt-1">
                  <span>0px (直角)</span>
                  <span>24px (大圆角)</span>
                </div>
              </div>
              <div>
                <Label className="text-zinc-300 text-sm">暗色模式</Label>
                <Select value={config.darkMode} onValueChange={(v) => updateConfig('darkMode', v)}>
                  <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white mt-1.5">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-800">
                    <SelectItem value="auto">自动（跟随系统）</SelectItem>
                    <SelectItem value="light">始终浅色</SelectItem>
                    <SelectItem value="dark">始终深色</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </TabsContent>

            {/* Advanced Tab */}
            <TabsContent value="advanced" className="space-y-4 pt-3">
              <div>
                <Label className="text-zinc-300 text-sm">自定义 CSS</Label>
                <p className="text-xs text-zinc-500 mt-1 mb-2">输入自定义CSS代码，将注入到网站前端页面中</p>
                <Textarea
                  value={config.customCss}
                  onChange={(e) => updateConfig('customCss', e.target.value)}
                  placeholder={`/* 自定义样式示例 */\n.hero-title {\n  font-size: 3rem;\n  font-weight: 800;\n}`}
                  rows={10}
                  className="bg-zinc-800 border-zinc-700 text-white font-mono text-sm"
                />
              </div>
              {/* Live preview of CSS variables */}
              <div className="p-4 rounded-lg bg-zinc-800/50 border border-zinc-800">
                <p className="text-xs text-zinc-500 mb-2">当前CSS变量预览</p>
                <pre className="text-xs text-zinc-300 font-mono whitespace-pre-wrap">
{`:root {
  --primary-color: ${config.primaryColor};
  --accent-color: ${config.accentColor};
  --font-heading: ${config.fontHeading};
  --font-body: ${config.fontBody};
  --content-width: ${config.contentWidth};
  --border-radius: ${config.borderRadius}px;
  --sidebar-position: ${config.sidebarPosition};
  --header-style: ${config.headerStyle};
}`}
                </pre>
              </div>
            </TabsContent>
          </div>

          {/* Live Preview Panel */}
          {showPreview && (
            <div className="hidden lg:block">
              <div className="sticky top-4">
                <div className="flex items-center gap-2 mb-2">
                  <Monitor className="h-4 w-4 text-zinc-400" />
                  <span className="text-xs text-zinc-400">实时预览</span>
                  <div className="ml-auto flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded border border-zinc-600" style={{ backgroundColor: config.primaryColor }} />
                    <div className="w-3 h-3 rounded border border-zinc-600" style={{ backgroundColor: config.accentColor }} />
                  </div>
                </div>
                <div className="rounded-xl overflow-hidden border border-zinc-700 bg-zinc-800" style={{ height: '420px' }}>
                  <iframe
                    ref={iframeRef}
                    src="/"
                    title="主题实时预览"
                    className="w-full h-full border-0"
                  />
                </div>
                <p className="text-[10px] text-zinc-500 mt-1.5 text-center">更改设置后预览将自动更新</p>
              </div>
            </div>
          )}
        </div>
      </Tabs>

      {/* Action buttons */}
      <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
        <Button
          variant="ghost"
          onClick={handleReset}
          className="gap-1.5 text-zinc-400 hover:text-white"
        >
          <RotateCcw className="h-4 w-4" />
          恢复默认
        </Button>
        <div className="flex items-center gap-2">
          <Button variant="ghost" onClick={onClose} className="text-zinc-400">取消</Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            保存并应用
          </Button>
        </div>
      </div>
    </div>
  );
}
