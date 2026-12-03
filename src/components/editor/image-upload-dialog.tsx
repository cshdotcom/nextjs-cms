'use client';

import { useState, useCallback, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Upload, Link as LinkIcon, Image as ImageIcon, Loader2, X, AlignLeft, AlignCenter, AlignRight, FolderOpen,
} from 'lucide-react';
import { toast } from 'sonner';
import { MediaLibraryPicker } from './media-library-picker';

interface ImageUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInsert: (attrs: { src: string; alt?: string; title?: string; width?: string; height?: string }) => void;
}

export function ImageUploadDialog({ open, onOpenChange, onInsert }: ImageUploadDialogProps) {
  const [tab, setTab] = useState<'upload' | 'url' | 'library'>('upload');
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [preview, setPreview] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // URL tab state
  const [url, setUrl] = useState('');
  const [urlPreview, setUrlPreview] = useState<string | null>(null);

  // Media library selected
  const [librarySelected, setLibrarySelected] = useState<{ url: string; altText?: string; originalName: string } | null>(null);

  // Common state
  const [altText, setAltText] = useState('');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [alignment, setAlignment] = useState<'left' | 'center' | 'right'>('center');

  const resetForm = useCallback(() => {
    setPreview(null);
    setFile(null);
    setUrl('');
    setUrlPreview(null);
    setAltText('');
    setWidth('');
    setHeight('');
    setAlignment('center');
    setDragOver(false);
    setLibrarySelected(null);
  }, []);

  const handleClose = useCallback((open: boolean) => {
    if (!open) resetForm();
    onOpenChange(open);
  }, [onOpenChange, resetForm]);

  const handleFileSelect = useCallback((selectedFile: File) => {
    if (!selectedFile.type.startsWith('image/')) {
      toast.error('请选择图片文件');
      return;
    }
    setFile(selectedFile);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target?.result as string);
    reader.readAsDataURL(selectedFile);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  }, [handleFileSelect]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  }, []);

  const handleDragLeave = useCallback(() => {
    setDragOver(false);
  }, []);

  const handleUrlPreview = useCallback(() => {
    if (url.trim()) {
      setUrlPreview(url.trim());
    }
  }, [url]);

  const handleUpload = useCallback(async () => {
    if (tab === 'upload' && !file) {
      toast.error('请选择要上传的图片');
      return;
    }
    if (tab === 'url' && !url.trim()) {
      toast.error('请输入图片URL');
      return;
    }
    if (tab === 'library' && !librarySelected) {
      toast.error('请从媒体库选择图片');
      return;
    }

    setUploading(true);
    try {
      let imageSrc = '';
      let autoAlt = altText;

      if (tab === 'upload' && file) {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('altText', altText);

        const res = await fetch('/api/media/upload', {
          method: 'POST',
          body: formData,
        });

        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || '上传失败');
        }

        const data = await res.json();
        imageSrc = data.url;
      } else if (tab === 'library' && librarySelected) {
        imageSrc = librarySelected.url;
        if (!autoAlt) autoAlt = librarySelected.altText || librarySelected.originalName;
      } else {
        imageSrc = url.trim();
      }

      onInsert({
        src: imageSrc,
        alt: autoAlt || undefined,
        width: width || undefined,
        height: height || undefined,
      });

      handleClose(false);
      toast.success('图片已插入');
    } catch (error: any) {
      toast.error(error.message || '操作失败');
    } finally {
      setUploading(false);
    }
  }, [tab, file, url, altText, width, height, onInsert, handleClose, librarySelected]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-zinc-900 border-zinc-700 text-white max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-white flex items-center gap-2">
            <ImageIcon className="h-5 w-5 text-emerald-400" />
            插入图片
          </DialogTitle>
        </DialogHeader>

        <Tabs value={tab} onValueChange={(v) => setTab(v as 'upload' | 'url' | 'library')} className="mt-2 flex-1 flex flex-col min-h-0">
          <TabsList className="bg-zinc-800 border border-zinc-700 w-full">
            <TabsTrigger value="upload" className="gap-1.5 flex-1 text-xs">
              <Upload className="h-3.5 w-3.5" />本地上传
            </TabsTrigger>
            <TabsTrigger value="library" className="gap-1.5 flex-1 text-xs">
              <FolderOpen className="h-3.5 w-3.5" />媒体库
            </TabsTrigger>
            <TabsTrigger value="url" className="gap-1.5 flex-1 text-xs">
              <LinkIcon className="h-3.5 w-3.5" />URL地址
            </TabsTrigger>
          </TabsList>

          <TabsContent value="upload" className="mt-3">
            {/* Drop zone */}
            <div
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
              className={`relative border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                dragOver
                  ? 'border-emerald-500 bg-emerald-500/5'
                  : 'border-zinc-700 hover:border-zinc-600 bg-zinc-800/50'
              }`}
            >
              {preview ? (
                <div className="relative">
                  <img
                    src={preview}
                    alt="预览"
                    className="max-h-40 mx-auto rounded-md object-contain"
                  />
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreview(null);
                      setFile(null);
                    }}
                    className="absolute top-1 right-1 bg-zinc-900/80 rounded-full p-1 hover:bg-zinc-800"
                  >
                    <X className="h-3.5 w-3.5 text-zinc-400" />
                  </button>
                </div>
              ) : (
                <div className="py-4">
                  <Upload className="h-8 w-8 mx-auto text-zinc-500 mb-2" />
                  <p className="text-sm text-zinc-400">拖放图片到此处，或点击选择文件</p>
                  <p className="text-xs text-zinc-600 mt-1">支持 JPG, PNG, GIF, WebP</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFileSelect(f);
                }}
                className="hidden"
              />
            </div>
          </TabsContent>

          <TabsContent value="library" className="mt-3 min-h-0 flex-1">
            <div className="h-[350px]">
              <MediaLibraryPicker
                onSelect={(media) => {
                  setLibrarySelected({ url: media.url, altText: media.altText || '', originalName: media.originalName });
                  if (!altText && media.altText) setAltText(media.altText);
                  if (!altText && !media.altText) setAltText(media.originalName);
                }}
                selectedUrl={librarySelected?.url}
                filterType="image"
              />
            </div>
            {librarySelected && (
              <div className="mt-2 p-2 rounded-lg bg-zinc-800/50 border border-zinc-700 flex items-center gap-3">
                <img src={librarySelected.url} alt="" className="h-10 w-10 rounded object-cover" />
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-zinc-300 truncate">{librarySelected.originalName}</p>
                  <p className="text-[10px] text-zinc-500">已选择</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setLibrarySelected(null)} className="h-6 w-6 p-0 text-zinc-500">
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="url" className="mt-3">
            <div className="space-y-3">
              <div>
                <Label className="text-zinc-300 text-xs">图片URL</Label>
                <div className="flex gap-2 mt-1">
                  <Input
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className="bg-zinc-800 border-zinc-700 text-white text-sm"
                    onKeyDown={(e) => { if (e.key === 'Enter') handleUrlPreview(); }}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleUrlPreview}
                    className="border-zinc-700 text-zinc-300 shrink-0"
                  >
                    预览
                  </Button>
                </div>
              </div>
              {urlPreview && (
                <div className="border border-zinc-700 rounded-lg p-3 bg-zinc-800/50">
                  <img
                    src={urlPreview}
                    alt="预览"
                    className="max-h-40 mx-auto rounded-md object-contain"
                    onError={() => {
                      setUrlPreview(null);
                      toast.error('图片加载失败，请检查URL');
                    }}
                  />
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        {/* Common fields */}
        <div className="space-y-3 mt-4">
          <div>
            <Label className="text-zinc-300 text-xs">替代文字 (alt)</Label>
            <Input
              value={altText}
              onChange={(e) => setAltText(e.target.value)}
              placeholder="描述图片内容，有助于SEO和无障碍访问"
              className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <Label className="text-zinc-300 text-xs">宽度</Label>
              <Input
                value={width}
                onChange={(e) => setWidth(e.target.value)}
                placeholder="如: 600 或 100%"
                className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
              />
            </div>
            <div className="flex-1">
              <Label className="text-zinc-300 text-xs">高度</Label>
              <Input
                value={height}
                onChange={(e) => setHeight(e.target.value)}
                placeholder="如: 400"
                className="bg-zinc-800 border-zinc-700 text-white text-sm mt-1"
              />
            </div>
          </div>

          <div>
            <Label className="text-zinc-300 text-xs">对齐方式</Label>
            <div className="flex gap-2 mt-1">
              {([
                { value: 'left' as const, icon: AlignLeft, label: '左对齐' },
                { value: 'center' as const, icon: AlignCenter, label: '居中' },
                { value: 'right' as const, icon: AlignRight, label: '右对齐' },
              ]).map(({ value, icon: Icon, label }) => (
                <Button
                  key={value}
                  variant="outline"
                  size="sm"
                  onClick={() => setAlignment(value)}
                  className={`flex-1 gap-1 ${
                    alignment === value
                      ? 'border-emerald-500/50 text-emerald-400 bg-emerald-500/10'
                      : 'border-zinc-700 text-zinc-400'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 mt-4 pt-3 border-t border-zinc-800">
          <Button
            variant="ghost"
            onClick={() => handleClose(false)}
            className="text-zinc-400"
          >
            取消
          </Button>
          <Button
            onClick={handleUpload}
            disabled={uploading || (tab === 'upload' ? !file : tab === 'url' ? !url.trim() : !librarySelected)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
          >
            {uploading ? (
              <><Loader2 className="h-4 w-4 animate-spin" />上传中...</>
            ) : (
              <><ImageIcon className="h-4 w-4" />插入图片</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
