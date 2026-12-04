'use client';

import { useAppStore } from '@/lib/store';
import type { BlockType, HeroContent, FeaturesContent, StatsContent, CTAContent, GalleryContent, TestimonialsContent, FAQContent, MarkdownContent, HTMLContent, SpacerContent, DividerContent, PricingContent, TimelineContent, TeamContent, ContactFormContent, MapEmbedContent, CounterContent, CTAVideoContent, NewsletterContent } from '@/types';
import { BLOCK_LABELS } from '@/types';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Trash2, Settings, Search, FileText } from 'lucide-react';
import { useState, useCallback } from 'react';
import { MarkdownEditorPanel } from './markdown-editor';
import {
  TableEditor, VideoEditor, QuoteEditor, ColumnsEditor, ButtonBlockEditor,
  HeadingEditor, ListEditor, CodeBlockEditor, MathEditor, CardEditor, ChartsEditor,
} from './content-block-editors';

function HeroEditor({ blockId, content }: { blockId: string; content: HeroContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<HeroContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Textarea value={content.subtitle} onChange={(e) => update({ subtitle: e.target.value })} rows={3} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>按钮文字</Label><Input value={content.buttonText} onChange={(e) => update({ buttonText: e.target.value })} /></div>
        <div><Label>按钮链接</Label><Input value={content.buttonUrl} onChange={(e) => update({ buttonUrl: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>次要按钮文字</Label><Input value={content.secondaryButtonText || ''} onChange={(e) => update({ secondaryButtonText: e.target.value })} /></div>
        <div><Label>次要按钮链接</Label><Input value={content.secondaryButtonUrl || ''} onChange={(e) => update({ secondaryButtonUrl: e.target.value })} /></div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>背景样式</Label>
          <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as HeroContent['backgroundStyle'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="gradient1">翡翠渐变</SelectItem>
              <SelectItem value="gradient2">紫罗兰渐变</SelectItem>
              <SelectItem value="gradient3">暖阳渐变</SelectItem>
              <SelectItem value="gradient4">深色渐变</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div><Label>对齐方式</Label>
          <Select value={content.alignment} onValueChange={(v) => update({ alignment: v as HeroContent['alignment'] })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="center">居中</SelectItem>
              <SelectItem value="left">左对齐</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}

function FeaturesEditor({ blockId, content }: { blockId: string; content: FeaturesContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<FeaturesContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateFeature = (idx: number, patch: Partial<FeaturesContent['features'][0]>) => {
    const features = [...content.features];
    features[idx] = { ...features[idx], ...patch };
    update({ features });
  };
  const addFeature = () => {
    update({ features: [...content.features, { icon: 'Zap', title: '新功能', description: '功能描述' }] });
  };
  const removeFeature = (idx: number) => {
    update({ features: content.features.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>列数</Label>
        <Select value={String(content.columns)} onValueChange={(v) => update({ columns: Number(v) as 2 | 3 | 4 })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2列</SelectItem>
            <SelectItem value="3">3列</SelectItem>
            <SelectItem value="4">4列</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-3">
        <div className="flex items-center justify-between"><Label>功能项</Label><Button variant="outline" size="sm" onClick={addFeature}>添加</Button></div>
        {content.features?.map((f, idx) => (
          <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">功能 {idx + 1}</span>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeFeature(idx)}><Trash2 className="h-3 w-3" /></Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-xs">图标</Label><Input value={f.icon} onChange={(e) => updateFeature(idx, { icon: e.target.value })} className="h-8 text-sm" /></div>
              <div><Label className="text-xs">标题</Label><Input value={f.title} onChange={(e) => updateFeature(idx, { title: e.target.value })} className="h-8 text-sm" /></div>
            </div>
            <div><Label className="text-xs">描述</Label><Input value={f.description} onChange={(e) => updateFeature(idx, { description: e.target.value })} className="h-8 text-sm" /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function StatsEditor({ blockId, content }: { blockId: string; content: StatsContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<StatsContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateStat = (idx: number, patch: Partial<StatsContent['stats'][0]>) => {
    const stats = [...content.stats];
    stats[idx] = { ...stats[idx], ...patch };
    update({ stats });
  };
  const addStat = () => {
    update({ stats: [...content.stats, { value: '0', label: '标签', suffix: '' }] });
  };
  const removeStat = (idx: number) => {
    update({ stats: content.stats.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>背景样式</Label>
        <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as StatsContent['backgroundStyle'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="default">默认</SelectItem>
            <SelectItem value="dark">深色</SelectItem>
            <SelectItem value="gradient">渐变</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.stats?.map((s, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">统计 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeStat(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label className="text-xs">数值</Label><Input value={s.value} onChange={(e) => updateStat(idx, { value: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">标签</Label><Input value={s.label} onChange={(e) => updateStat(idx, { label: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">后缀</Label><Input value={s.suffix || ''} onChange={(e) => updateStat(idx, { suffix: e.target.value })} className="h-8 text-sm" /></div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addStat} className="w-full">添加统计项</Button>
    </div>
  );
}

function CTAEditor({ blockId, content }: { blockId: string; content: CTAContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<CTAContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>按钮文字</Label><Input value={content.buttonText} onChange={(e) => update({ buttonText: e.target.value })} /></div>
        <div><Label>按钮链接</Label><Input value={content.buttonUrl} onChange={(e) => update({ buttonUrl: e.target.value })} /></div>
      </div>
      <div><Label>背景样式</Label>
        <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as CTAContent['backgroundStyle'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">渐变</SelectItem>
            <SelectItem value="dark">深色</SelectItem>
            <SelectItem value="light">浅色</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function HTMLEditorPanel({ blockId, content }: { blockId: string; content: HTMLContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const [tab, setTab] = useState('edit');
  return (
    <div className="space-y-3">
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full">
          <TabsTrigger value="edit" className="flex-1">代码</TabsTrigger>
          <TabsTrigger value="preview" className="flex-1">预览</TabsTrigger>
        </TabsList>
        <TabsContent value="edit">
          <Textarea
            value={content.content}
            onChange={(e) => updateBlock(blockId, JSON.stringify({ content: e.target.value }))}
            rows={16}
            className="font-mono text-sm"
            placeholder="在此输入 HTML 代码..."
          />
        </TabsContent>
        <TabsContent value="preview">
          <div
            className="p-4 border rounded-lg bg-muted/20 min-h-[300px]"
            dangerouslySetInnerHTML={{ __html: content.content }}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SpacerEditor({ blockId, content }: { blockId: string; content: SpacerContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  return (
    <div><Label>高度 (px)</Label><Input type="number" value={content.height} onChange={(e) => updateBlock(blockId, JSON.stringify({ height: Number(e.target.value) }))} /></div>
  );
}

function DividerEditor({ blockId, content }: { blockId: string; content: DividerContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  return (
    <div className="space-y-3">
      <div><Label>样式</Label>
        <Select value={content.style} onValueChange={(v) => updateBlock(blockId, JSON.stringify({ ...content, style: v as DividerContent['style'] }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="solid">实线</SelectItem>
            <SelectItem value="dashed">虚线</SelectItem>
            <SelectItem value="dotted">点线</SelectItem>
            <SelectItem value="gradient">渐变</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div><Label>宽度</Label>
        <Select value={content.width} onValueChange={(v) => updateBlock(blockId, JSON.stringify({ ...content, width: v as DividerContent['width'] }))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="full">全宽</SelectItem>
            <SelectItem value="centered">居中</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function TestimonialsEditor({ blockId, content }: { blockId: string; content: TestimonialsContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<TestimonialsContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateItem = (idx: number, patch: Partial<TestimonialsContent['testimonials'][0]>) => {
    const testimonials = [...content.testimonials];
    testimonials[idx] = { ...testimonials[idx], ...patch };
    update({ testimonials });
  };
  const removeItem = (idx: number) => {
    update({ testimonials: content.testimonials.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      {content.testimonials?.map((t, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">评价 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div><Label className="text-xs">内容</Label><Textarea value={t.content} onChange={(e) => updateItem(idx, { content: e.target.value })} rows={2} className="text-sm" /></div>
          <div className="grid grid-cols-3 gap-2">
            <div><Label className="text-xs">姓名</Label><Input value={t.name} onChange={(e) => updateItem(idx, { name: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">职位</Label><Input value={t.role} onChange={(e) => updateItem(idx, { role: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">公司</Label><Input value={t.company || ''} onChange={(e) => updateItem(idx, { company: e.target.value })} className="h-8 text-sm" /></div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ testimonials: [...content.testimonials, { name: '客户', role: '职位', content: '评价内容', rating: 5 }] })} className="w-full">添加评价</Button>
    </div>
  );
}

function FAQEditor({ blockId, content }: { blockId: string; content: FAQContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<FAQContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateItem = (idx: number, patch: Partial<FAQContent['items'][0]>) => {
    const items = [...content.items];
    items[idx] = { ...items[idx], ...patch };
    update({ items });
  };
  const removeItem = (idx: number) => {
    update({ items: content.items.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      {content.items?.map((item, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">问题 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div><Label className="text-xs">问题</Label><Input value={item.question} onChange={(e) => updateItem(idx, { question: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs">回答</Label><Textarea value={item.answer} onChange={(e) => updateItem(idx, { answer: e.target.value })} rows={2} className="text-sm" /></div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ items: [...content.items, { question: '新问题', answer: '回答内容' }] })} className="w-full">添加问题</Button>
    </div>
  );
}

function GalleryEditor({ blockId, content }: { blockId: string; content: GalleryContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<GalleryContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const removeItem = (idx: number) => {
    update({ items: content.items.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>列数</Label>
        <Select value={String(content.columns)} onValueChange={(v) => update({ columns: Number(v) as 2 | 3 | 4 })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2列</SelectItem>
            <SelectItem value="3">3列</SelectItem>
            <SelectItem value="4">4列</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.items?.map((item, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">图片 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div><Label className="text-xs">URL</Label><Input value={item.url} onChange={(e) => {
            const items = [...content.items]; items[idx] = { ...items[idx], url: e.target.value }; update({ items });
          }} className="h-8 text-sm" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">替代文本</Label><Input value={item.alt} onChange={(e) => {
              const items = [...content.items]; items[idx] = { ...items[idx], alt: e.target.value }; update({ items });
            }} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">标题</Label><Input value={item.caption || ''} onChange={(e) => {
              const items = [...content.items]; items[idx] = { ...items[idx], caption: e.target.value }; update({ items });
            }} className="h-8 text-sm" /></div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ items: [...content.items, { url: 'https://picsum.photos/seed/new/600/400', alt: '新图片', caption: '' }] })} className="w-full">添加图片</Button>
    </div>
  );
}

// ── New Block Editors ────────────────────────────────────────

function PricingEditor({ blockId, content }: { blockId: string; content: PricingContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<PricingContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updatePlan = (idx: number, patch: Partial<PricingContent['plans'][0]>) => {
    const plans = [...content.plans];
    plans[idx] = { ...plans[idx], ...patch };
    update({ plans });
  };
  const removePlan = (idx: number) => {
    update({ plans: content.plans.filter((_, i) => i !== idx) });
  };
  const addPlan = () => {
    update({ plans: [...content.plans, { name: '新方案', price: '¥0', period: '/月', description: '', features: ['功能1', '功能2'], buttonText: '选择', buttonUrl: '#', highlighted: false }] });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>列数</Label>
        <Select value={String(content.columns)} onValueChange={(v) => update({ columns: Number(v) as 2 | 3 | 4 })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2列</SelectItem>
            <SelectItem value="3">3列</SelectItem>
            <SelectItem value="4">4列</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.plans?.map((plan, idx) => (
        <div key={idx} className={`p-3 rounded-lg border space-y-2 ${plan.highlighted ? 'border-emerald-500/50 bg-emerald-500/5' : 'bg-muted/30'}`}>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">方案 {idx + 1}</span>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" className={`h-6 text-[10px] ${plan.highlighted ? 'text-emerald-500' : 'text-zinc-500'}`} onClick={() => updatePlan(idx, { highlighted: !plan.highlighted })}>
                {plan.highlighted ? '★ 推荐' : '☆ 推荐'}
              </Button>
              <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removePlan(idx)}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">名称</Label><Input value={plan.name} onChange={(e) => updatePlan(idx, { name: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">价格</Label><Input value={plan.price} onChange={(e) => updatePlan(idx, { price: e.target.value })} className="h-8 text-sm" /></div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">周期</Label><Input value={plan.period || ''} onChange={(e) => updatePlan(idx, { period: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">描述</Label><Input value={plan.description || ''} onChange={(e) => updatePlan(idx, { description: e.target.value })} className="h-8 text-sm" /></div>
          </div>
          <div><Label className="text-xs">功能列表 (每行一个)</Label>
            <Textarea value={plan.features?.join('\n') || ''} onChange={(e) => updatePlan(idx, { features: e.target.value.split('\n').filter(Boolean) })} rows={3} className="text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">按钮文字</Label><Input value={plan.buttonText} onChange={(e) => updatePlan(idx, { buttonText: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">按钮链接</Label><Input value={plan.buttonUrl} onChange={(e) => updatePlan(idx, { buttonUrl: e.target.value })} className="h-8 text-sm" /></div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={addPlan} className="w-full">添加价格方案</Button>
    </div>
  );
}

function TimelineEditor({ blockId, content }: { blockId: string; content: TimelineContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<TimelineContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateItem = (idx: number, patch: Partial<TimelineContent['items'][0]>) => {
    const items = [...content.items];
    items[idx] = { ...items[idx], ...patch };
    update({ items });
  };
  const removeItem = (idx: number) => {
    update({ items: content.items.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>样式</Label>
        <Select value={content.style} onValueChange={(v) => update({ style: v as TimelineContent['style'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="vertical">垂直</SelectItem>
            <SelectItem value="horizontal">水平</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.items?.map((item, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">事件 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">标题</Label><Input value={item.title} onChange={(e) => updateItem(idx, { title: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">日期</Label><Input value={item.date} onChange={(e) => updateItem(idx, { date: e.target.value })} className="h-8 text-sm" /></div>
          </div>
          <div><Label className="text-xs">描述</Label><Textarea value={item.description} onChange={(e) => updateItem(idx, { description: e.target.value })} rows={2} className="text-sm" /></div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ items: [...content.items, { title: '新事件', date: '2024', description: '事件描述' }] })} className="w-full">添加事件</Button>
    </div>
  );
}

function TeamEditor({ blockId, content }: { blockId: string; content: TeamContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<TeamContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateMember = (idx: number, patch: Partial<TeamContent['members'][0]>) => {
    const members = [...content.members];
    members[idx] = { ...members[idx], ...patch };
    update({ members });
  };
  const removeMember = (idx: number) => {
    update({ members: content.members.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>列数</Label>
        <Select value={String(content.columns)} onValueChange={(v) => update({ columns: Number(v) as 2 | 3 | 4 })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="2">2列</SelectItem>
            <SelectItem value="3">3列</SelectItem>
            <SelectItem value="4">4列</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.members?.map((m, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">成员 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeMember(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div><Label className="text-xs">姓名</Label><Input value={m.name} onChange={(e) => updateMember(idx, { name: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">职位</Label><Input value={m.role} onChange={(e) => updateMember(idx, { role: e.target.value })} className="h-8 text-sm" /></div>
          </div>
          <div><Label className="text-xs">头像URL</Label><Input value={m.avatar || ''} onChange={(e) => updateMember(idx, { avatar: e.target.value })} className="h-8 text-sm" /></div>
          <div><Label className="text-xs">简介</Label><Textarea value={m.bio || ''} onChange={(e) => updateMember(idx, { bio: e.target.value })} rows={2} className="text-sm" /></div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ members: [...content.members, { name: '新成员', role: '职位', avatar: '', bio: '' }] })} className="w-full">添加成员</Button>
    </div>
  );
}

function ContactFormEditor({ blockId, content }: { blockId: string; content: ContactFormContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<ContactFormContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>提交按钮文字</Label><Input value={content.submitText} onChange={(e) => update({ submitText: e.target.value })} /></div>
      <div><Label>成功消息</Label><Input value={content.successMessage || ''} onChange={(e) => update({ successMessage: e.target.value })} /></div>
      <div><Label>收件邮箱</Label><Input value={content.recipientEmail || ''} onChange={(e) => update({ recipientEmail: e.target.value })} placeholder="admin@example.com" /></div>
      <div className="space-y-2">
        <Label>表单字段</Label>
        {content.fields?.map((field, idx) => (
          <div key={idx} className="p-2 rounded border bg-muted/30 flex items-center gap-2">
            <span className="text-xs flex-1">{field.label} ({field.type}{field.required ? ' *' : ''})</span>
            <Button variant="ghost" size="icon" className="h-5 w-5" onClick={() => {
              update({ fields: content.fields.filter((_, i) => i !== idx) });
            }}><Trash2 className="h-3 w-3" /></Button>
          </div>
        ))}
        <Button variant="outline" size="sm" onClick={() => update({ fields: [...(content.fields || []), { name: 'field_' + Date.now(), type: 'text', label: '新字段', required: false, placeholder: '' }] })} className="w-full text-xs">添加字段</Button>
      </div>
    </div>
  );
}

function MapEmbedEditor({ blockId, content }: { blockId: string; content: MapEmbedContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<MapEmbedContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>嵌入URL</Label><Textarea value={content.embedUrl} onChange={(e) => update({ embedUrl: e.target.value })} rows={2} className="text-sm" placeholder="https://www.google.com/maps/embed?..." /></div>
      <div><Label>地址</Label><Input value={content.address || ''} onChange={(e) => update({ address: e.target.value })} /></div>
      <div><Label>高度 (px)</Label><Input value={content.height || '400'} onChange={(e) => update({ height: e.target.value })} /></div>
    </div>
  );
}

function CounterEditor({ blockId, content }: { blockId: string; content: CounterContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<CounterContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  const updateItem = (idx: number, patch: Partial<CounterContent['items'][0]>) => {
    const items = [...content.items];
    items[idx] = { ...items[idx], ...patch };
    update({ items });
  };
  const removeItem = (idx: number) => {
    update({ items: content.items.filter((_, i) => i !== idx) });
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title || ''} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Input value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} /></div>
      <div><Label>背景样式</Label>
        <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as CounterContent['backgroundStyle'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="default">默认</SelectItem>
            <SelectItem value="dark">深色</SelectItem>
            <SelectItem value="gradient">渐变</SelectItem>
          </SelectContent>
        </Select>
      </div>
      {content.items?.map((item, idx) => (
        <div key={idx} className="p-3 rounded-lg border space-y-2 bg-muted/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium">计数器 {idx + 1}</span>
            <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => removeItem(idx)}><Trash2 className="h-3 w-3" /></Button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            <div><Label className="text-xs">前缀</Label><Input value={item.prefix || ''} onChange={(e) => updateItem(idx, { prefix: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">数值</Label><Input type="number" value={item.value} onChange={(e) => updateItem(idx, { value: Number(e.target.value) })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">后缀</Label><Input value={item.suffix || ''} onChange={(e) => updateItem(idx, { suffix: e.target.value })} className="h-8 text-sm" /></div>
            <div><Label className="text-xs">标签</Label><Input value={item.label} onChange={(e) => updateItem(idx, { label: e.target.value })} className="h-8 text-sm" /></div>
          </div>
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={() => update({ items: [...content.items, { value: 0, label: '标签', suffix: '' }] })} className="w-full">添加计数器</Button>
    </div>
  );
}

function CTAVideoEditor({ blockId, content }: { blockId: string; content: CTAVideoContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<CTAVideoContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Textarea value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} rows={2} /></div>
      <div><Label>视频URL</Label><Input value={content.videoUrl} onChange={(e) => update({ videoUrl: e.target.value })} /></div>
      <div><Label>视频类型</Label>
        <Select value={content.videoType} onValueChange={(v) => update({ videoType: v as CTAVideoContent['videoType'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="youtube">YouTube</SelectItem>
            <SelectItem value="bilibili">Bilibili</SelectItem>
            <SelectItem value="native">原生视频</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label>按钮文字</Label><Input value={content.buttonText || ''} onChange={(e) => update({ buttonText: e.target.value })} /></div>
        <div><Label>按钮链接</Label><Input value={content.buttonUrl || ''} onChange={(e) => update({ buttonUrl: e.target.value })} /></div>
      </div>
      <div><Label>背景样式</Label>
        <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as CTAVideoContent['backgroundStyle'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">渐变</SelectItem>
            <SelectItem value="dark">深色</SelectItem>
            <SelectItem value="light">浅色</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function NewsletterEditor({ blockId, content }: { blockId: string; content: NewsletterContent }) {
  const updateBlock = useAppStore((s) => s.updateBlock);
  const update = (patch: Partial<NewsletterContent>) => {
    updateBlock(blockId, JSON.stringify({ ...content, ...patch }));
  };
  return (
    <div className="space-y-4">
      <div><Label>标题</Label><Input value={content.title} onChange={(e) => update({ title: e.target.value })} /></div>
      <div><Label>副标题</Label><Textarea value={content.subtitle || ''} onChange={(e) => update({ subtitle: e.target.value })} rows={2} /></div>
      <div><Label>输入框占位符</Label><Input value={content.placeholder || ''} onChange={(e) => update({ placeholder: e.target.value })} /></div>
      <div><Label>按钮文字</Label><Input value={content.buttonText} onChange={(e) => update({ buttonText: e.target.value })} /></div>
      <div><Label>隐私说明</Label><Input value={content.description || ''} onChange={(e) => update({ description: e.target.value })} /></div>
      <div><Label>背景样式</Label>
        <Select value={content.backgroundStyle} onValueChange={(v) => update({ backgroundStyle: v as NewsletterContent['backgroundStyle'] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="gradient">渐变</SelectItem>
            <SelectItem value="dark">深色</SelectItem>
            <SelectItem value="light">浅色</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

function SEOEditor() {
  const currentPage = useAppStore((s) => s.currentPage);
  const updatePageSEO = useAppStore((s) => s.updatePageSEO);
  if (!currentPage) return null;
  return (
    <div className="space-y-4">
      <div><Label>页面标题</Label><Input value={currentPage.title} onChange={(e) => updatePageSEO({ title: e.target.value })} /></div>
      <div><Label>页面描述</Label><Textarea value={currentPage.description || ''} onChange={(e) => updatePageSEO({ description: e.target.value })} rows={3} /></div>
      <div><Label>关键词</Label><Input value={currentPage.keywords || ''} onChange={(e) => updatePageSEO({ keywords: e.target.value })} placeholder="关键词1,关键词2,..." /></div>
      <div><Label>OG图片URL</Label><Input value={currentPage.ogImage || ''} onChange={(e) => updatePageSEO({ ogImage: e.target.value })} placeholder="https://..." /></div>
    </div>
  );
}

export function BlockEditorPanel() {
  const currentPage = useAppStore((s) => s.currentPage);
  const selectedBlockId = useAppStore((s) => s.selectedBlockId);
  const setSelectedBlockId = useAppStore((s) => s.setSelectedBlockId);
  const deleteBlock = useAppStore((s) => s.deleteBlock);

  if (!currentPage) return null;

  const selectedBlock = currentPage.blocks.find((b) => b.id === selectedBlockId);

  const renderEditor = () => {
    if (!selectedBlock) return <div className="text-center text-muted-foreground py-12 text-sm">选择一个区块进行编辑</div>;
    let content;
    try { content = JSON.parse(selectedBlock.content); } catch { content = {}; }
    switch (selectedBlock.type as BlockType) {
      case 'hero': return <HeroEditor blockId={selectedBlock.id} content={content} />;
      case 'features': return <FeaturesEditor blockId={selectedBlock.id} content={content} />;
      case 'stats': return <StatsEditor blockId={selectedBlock.id} content={content} />;
      case 'cta': return <CTAEditor blockId={selectedBlock.id} content={content} />;
      case 'gallery': return <GalleryEditor blockId={selectedBlock.id} content={content} />;
      case 'testimonials': return <TestimonialsEditor blockId={selectedBlock.id} content={content} />;
      case 'faq': return <FAQEditor blockId={selectedBlock.id} content={content} />;
      case 'markdown': return <MarkdownEditorPanel blockId={selectedBlock.id} content={content} />;
      case 'html': return <HTMLEditorPanel blockId={selectedBlock.id} content={content} />;
      case 'spacer': return <SpacerEditor blockId={selectedBlock.id} content={content} />;
      case 'divider': return <DividerEditor blockId={selectedBlock.id} content={content} />;
      case 'pricing': return <PricingEditor blockId={selectedBlock.id} content={content} />;
      case 'timeline': return <TimelineEditor blockId={selectedBlock.id} content={content} />;
      case 'team': return <TeamEditor blockId={selectedBlock.id} content={content} />;
      case 'contact_form': return <ContactFormEditor blockId={selectedBlock.id} content={content} />;
      case 'map_embed': return <MapEmbedEditor blockId={selectedBlock.id} content={content} />;
      case 'counter': return <CounterEditor blockId={selectedBlock.id} content={content} />;
      case 'cta_video': return <CTAVideoEditor blockId={selectedBlock.id} content={content} />;
      case 'newsletter': return <NewsletterEditor blockId={selectedBlock.id} content={content} />;
      case 'table': return <TableEditor blockId={selectedBlock.id} content={content} />;
      case 'video': return <VideoEditor blockId={selectedBlock.id} content={content} />;
      case 'quote': return <QuoteEditor blockId={selectedBlock.id} content={content} />;
      case 'columns': return <ColumnsEditor blockId={selectedBlock.id} content={content} />;
      case 'button': return <ButtonBlockEditor blockId={selectedBlock.id} content={content} />;
      case 'heading': return <HeadingEditor blockId={selectedBlock.id} content={content} />;
      case 'list': return <ListEditor blockId={selectedBlock.id} content={content} />;
      case 'code': return <CodeBlockEditor blockId={selectedBlock.id} content={content} />;
      case 'math': return <MathEditor blockId={selectedBlock.id} content={content} />;
      case 'card': return <CardEditor blockId={selectedBlock.id} content={content} />;
      case 'charts': return <ChartsEditor blockId={selectedBlock.id} content={content} />;
      default: return <div className="text-muted-foreground text-sm">暂无编辑器</div>;
    }
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-4">
        <Tabs defaultValue="block">
          <TabsList className="w-full">
            <TabsTrigger value="block" className="flex-1 gap-1"><Settings className="h-3 w-3" />区块</TabsTrigger>
            <TabsTrigger value="seo" className="flex-1 gap-1"><Search className="h-3 w-3" />SEO</TabsTrigger>
          </TabsList>
          <TabsContent value="block">
            {selectedBlock && (
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-semibold text-sm">{BLOCK_LABELS[selectedBlock.type as BlockType]}</h3>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-red-500 hover:text-red-600" onClick={() => { deleteBlock(selectedBlock.id); setSelectedBlockId(null); }}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            )}
            {renderEditor()}
          </TabsContent>
          <TabsContent value="seo">
            <SEOEditor />
          </TabsContent>
        </Tabs>
      </div>
    </ScrollArea>
  );
}
