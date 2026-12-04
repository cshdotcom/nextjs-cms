'use client';

import { useEffect, useState, useRef, useCallback, useMemo, Suspense } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { AdminLayoutInner } from '@/components/admin/admin-layout';
import { GalleryLightbox } from '@/components/admin/gallery-lightbox';
import { resolveMediaUrl } from '@/lib/media-url';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import {
  Upload, Trash2, Search as SearchIcon, Loader2,
  FolderOpen, Grid3X3, List, Copy, ExternalLink, X, FileText, Film, Music, File,
  Image as ImageIcon,
  FolderPlus, Folder, ChevronRight, ChevronDown, Pencil, Check, ArrowRight,
  Images, Move, CheckSquare, ImagePlus, Calendar, HardDrive, Crop, LayoutGrid, Columns3, Square
} from 'lucide-react';

// ========== Types ==========

interface MediaItem {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  thumbUrl?: string;
  width?: number;
  height?: number;
  altText?: string;
  description?: string;
  folderId?: string | null;
  createdAt: string;
  folder?: { id: string; name: string } | null;
}

interface FolderNode {
  id: string;
  name: string;
  parentId: string | null;
  children: FolderNode[];
  mediaCount: number;
}

interface FlatFolder {
  id: string;
  name: string;
  parentId: string | null;
  mediaCount: number;
}

// ========== Helper Functions ==========

function formatSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / 1048576).toFixed(1) + ' MB';
}

function getFileIcon(mimeType: string) {
  if (mimeType.startsWith('image/')) return <ImageIcon className="h-8 w-8 text-emerald-400" />;
  if (mimeType.startsWith('video/')) return <Film className="h-8 w-8 text-blue-400" />;
  if (mimeType.startsWith('audio/')) return <Music className="h-8 w-8 text-purple-400" />;
  if (mimeType.includes('pdf')) return <FileText className="h-8 w-8 text-red-400" />;
  return <File className="h-8 w-8 text-zinc-400" />;
}

function isImage(mimeType: string) {
  return mimeType.startsWith('image/');
}

function getFolderBreadcrumb(flatFolders: FlatFolder[], folderId: string | null): FlatFolder[] {
  if (!folderId) return [];
  const breadcrumb: FlatFolder[] = [];
  let current = flatFolders.find(f => f.id === folderId);
  while (current) {
    breadcrumb.unshift(current);
    current = current.parentId ? flatFolders.find(f => f.id === current!.parentId) : undefined;
  }
  return breadcrumb;
}

// ========== Folder Tree Item Component ==========

function FolderTreeItem({
  folder,
  depth,
  selectedFolderId,
  onSelect,
  onRename,
  onDelete,
}: {
  folder: FolderNode;
  depth: number;
  selectedFolderId: string | null;
  onSelect: (id: string | null) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState(folder.name);
  const inputRef = useRef<HTMLInputElement>(null);

  const isSelected = selectedFolderId === folder.id;
  const hasChildren = folder.children.length > 0;

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const handleRenameSubmit = () => {
    const trimmed = editName.trim();
    if (trimmed && trimmed !== folder.name) {
      onRename(folder.id, trimmed);
    } else {
      setEditName(folder.name);
    }
    setEditing(false);
  };

  return (
    <div>
      <div
        className={`group flex items-center gap-1 py-1.5 px-2 rounded-md cursor-pointer transition-colors ${
          isSelected ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
        }`}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(folder.id)}
      >
        {hasChildren ? (
          <button onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }} className="shrink-0 p-0.5 hover:text-zinc-200">
            {expanded ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="w-[18px] shrink-0" />
        )}
        <Folder className="h-4 w-4 shrink-0" style={{ color: isSelected ? '#34d399' : undefined }} />
        {editing ? (
          <input
            ref={inputRef}
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => { if (e.key === 'Enter') handleRenameSubmit(); if (e.key === 'Escape') { setEditName(folder.name); setEditing(false); } }}
            className="flex-1 min-w-0 bg-zinc-800 border border-zinc-600 rounded px-1.5 py-0.5 text-xs text-white outline-none focus:border-emerald-500"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 min-w-0 truncate text-xs font-medium">{folder.name}</span>
        )}
        <span className="text-[10px] text-zinc-600 shrink-0">{folder.mediaCount}</span>
        {!editing && (
          <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
            <button
              onClick={(e) => { e.stopPropagation(); setEditing(true); setEditName(folder.name); }}
              className="p-0.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-zinc-300"
              title="重命名"
            >
              <Pencil className="h-3 w-3" />
            </button>
            {folder.mediaCount === 0 && folder.children.length === 0 && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(folder.id); }}
                className="p-0.5 rounded hover:bg-zinc-700 text-zinc-500 hover:text-red-400"
                title="删除"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            )}
          </div>
        )}
      </div>
      {expanded && hasChildren && (
        <div>
          {folder.children.map((child) => (
            <FolderTreeItem
              key={child.id}
              folder={child}
              depth={depth + 1}
              selectedFolderId={selectedFolderId}
              onSelect={onSelect}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ========== Main Media Page Component ==========

// ========== Album Card Component ==========

function AlbumCard({
  folder,
  onClick,
}: {
  folder: FolderNode;
  onClick: () => void;
}) {
  // We'll find a thumbnail from the folder's media count context
  // For simplicity, we show the folder icon if no thumbnail is available
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -2 }}
      className="group cursor-pointer"
      onClick={onClick}
    >
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden hover:border-zinc-700 transition-all">
        {/* Album thumbnail */}
        <div className="aspect-[4/3] bg-zinc-800 relative overflow-hidden">
          <div className="absolute inset-0 flex items-center justify-center">
            <Folder className="h-12 w-12 text-zinc-600 group-hover:text-emerald-500/50 transition-colors" />
          </div>
          {/* Gradient overlay at bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-zinc-900 to-transparent" />
        </div>
        {/* Album info */}
        <div className="p-3">
          <h3 className="text-sm font-semibold text-white truncate group-hover:text-emerald-400 transition-colors">{folder.name}</h3>
          <p className="text-xs text-zinc-500 mt-0.5">{folder.mediaCount} 张图片</p>
        </div>
      </div>
    </motion.div>
  );
}

// ========== Inner Page Component (needs useSearchParams in Suspense) ==========

function MediaPageInner() {
  const { data: session, status } = useSession();
  const router = useRouter();

  // Media state
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [gridSize, setGridSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [typeFilter, setTypeFilter] = useState('all');
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });

  // Gallery mode detection
  const searchParams = useSearchParams();
  const isGalleryMode = searchParams.get('view') === 'gallery';

  // Auto-set image filter in gallery mode
  useEffect(() => {
    if (isGalleryMode && typeFilter !== 'image') {
      setTypeFilter('image');
    }
  }, [isGalleryMode, typeFilter]);

  // Lightbox state
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  // Filter images only for gallery mode
  const galleryImages = useMemo(() => media.filter(m => isImage(m.mimeType)), [media]);

  // Date-filtered media
  const filteredMedia = useMemo(() => {
    return media.filter(m => {
      if (dateRange.start) {
        const itemDate = new Date(m.createdAt).toISOString().split('T')[0];
        if (itemDate < dateRange.start) return false;
      }
      if (dateRange.end) {
        const itemDate = new Date(m.createdAt).toISOString().split('T')[0];
        if (itemDate > dateRange.end) return false;
      }
      return true;
    });
  }, [media, dateRange]);

  // Storage usage calculation
  const storageInfo = useMemo(() => {
    const totalSize = media.reduce((sum, m) => sum + m.size, 0);
    const maxStorage = 500 * 1024 * 1024; // 500MB limit
    const usedPercent = Math.min(100, (totalSize / maxStorage) * 100);
    return { totalSize, maxStorage, usedPercent };
  }, [media]);

  // Grid size class mapping
  const gridSizeClasses = useMemo(() => {
    if (gridSize === 'small') return 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-2';
    if (gridSize === 'large') return 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4';
    return 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3';
  }, [gridSize]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<{ current: number; total: number; fileName: string } | null>(null);
  const [selectedMedia, setSelectedMedia] = useState<MediaItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Folder state
  const [folders, setFolders] = useState<FolderNode[]>([]);
  const [flatFolders, setFlatFolders] = useState<FlatFolder[]>([]);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [showFolderDialog, setShowFolderDialog] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderParent, setNewFolderParent] = useState<string>('');

  // Batch selection state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showBatchDeleteDialog, setShowBatchDeleteDialog] = useState(false);
  const [showBatchMoveDialog, setShowBatchMoveDialog] = useState(false);
  const [batchMoveFolderId, setBatchMoveFolderId] = useState<string>('');

  // Detail dialog editing state
  const [editAltText, setEditAltText] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editFolderId, setEditFolderId] = useState<string>('');
  const [detailSaving, setDetailSaving] = useState(false);

  // ========== Effects ==========

  useEffect(() => { if (status === 'unauthenticated') router.push('/admin/login'); }, [status, router]);
  useEffect(() => { if (status === 'authenticated') { fetchMedia(); fetchFolders(); } }, [status, searchQuery, typeFilter, selectedFolderId]);

  // Open lightbox for gallery mode
  const openLightbox = (item: MediaItem) => {
    const idx = galleryImages.findIndex(m => m.id === item.id);
    if (idx >= 0) {
      setLightboxIndex(idx);
      setLightboxOpen(true);
    }
  };

  // ========== Data Fetching ==========

  const fetchMedia = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.set('search', searchQuery);
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (selectedFolderId) params.set('folderId', selectedFolderId);
      else if (selectedFolderId === null) params.set('folderId', 'null');
      const res = await fetch(`/api/media?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMedia(Array.isArray(data) ? data : data.data || []);
      }
    } catch { toast.error('加载媒体失败'); }
    finally { setLoading(false); }
  }, [searchQuery, typeFilter, selectedFolderId]);

  const fetchFolders = async () => {
    try {
      const res = await fetch('/api/media/folders');
      if (res.ok) {
        const data = await res.json();
        setFolders(data.tree || []);
        setFlatFolders(data.flat || []);
      }
    } catch { toast.error('加载文件夹失败'); }
  };

  // ========== Upload ==========

  const handleUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploading(true);
    const fileArray = Array.from(files);
    try {
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setUploadProgress({ current: i + 1, total: fileArray.length, fileName: file.name });
        const formData = new FormData();
        formData.append('file', file);
        if (selectedFolderId) formData.append('folderId', selectedFolderId);
        const res = await fetch('/api/media/upload', { method: 'POST', body: formData });
        if (!res.ok) {
          const data = await res.json();
          toast.error(data.error || `上传 ${file.name} 失败`);
        }
      }
      toast.success(`已上传 ${fileArray.length} 个文件`);
      fetchMedia();
      fetchFolders();
    } catch { toast.error('上传失败'); }
    finally { setUploading(false); setUploadProgress(null); }
  };

  // ========== Delete ==========

  const deleteMedia = async (id: string) => {
    if (!confirm('确定删除此文件？')) return;
    try {
      const res = await fetch(`/api/media/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('已删除'); fetchMedia(); fetchFolders(); setSelectedMedia(null); }
      else toast.error('删除失败');
    } catch { toast.error('删除失败'); }
  };

  // ========== Copy URL ==========

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(window.location.origin + url);
    toast.success('链接已复制');
  };

  const batchCopyUrls = () => {
    const urls = media
      .filter(m => selectedIds.has(m.id))
      .map(m => window.location.origin + m.url);
    navigator.clipboard.writeText(urls.join('\n'));
    toast.success(`已复制 ${urls.length} 个链接`);
  };

  // ========== Batch Operations ==========

  const batchDelete = async () => {
    try {
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'batch-delete', ids: Array.from(selectedIds) }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`已删除 ${data.deleted} 个文件`);
        setSelectedIds(new Set());
        fetchMedia();
        fetchFolders();
      } else {
        toast.error('批量删除失败');
      }
    } catch { toast.error('批量删除失败'); }
    setShowBatchDeleteDialog(false);
  };

  const batchMove = async () => {
    try {
      const targetFolderId = batchMoveFolderId === '__root__' ? null : batchMoveFolderId;
      const res = await fetch('/api/media', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'batch-move', ids: Array.from(selectedIds), folderId: targetFolderId }),
      });
      if (res.ok) {
        const data = await res.json();
        toast.success(`已移动 ${data.moved} 个文件`);
        setSelectedIds(new Set());
        fetchMedia();
        fetchFolders();
      } else {
        toast.error('批量移动失败');
      }
    } catch { toast.error('批量移动失败'); }
    setShowBatchMoveDialog(false);
  };

  // ========== Folder Operations ==========

  const createFolder = async () => {
    if (!newFolderName.trim()) { toast.error('文件夹名称不能为空'); return; }
    try {
      const res = await fetch('/api/media/folders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newFolderName.trim(), parentId: newFolderParent || null }),
      });
      if (res.ok) {
        toast.success('文件夹已创建');
        setNewFolderName('');
        setNewFolderParent('');
        setShowFolderDialog(false);
        fetchFolders();
      } else {
        const data = await res.json();
        toast.error(data.error || '创建失败');
      }
    } catch { toast.error('创建文件夹失败'); }
  };

  const renameFolder = async (id: string, name: string) => {
    try {
      const res = await fetch(`/api/media/folders/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name }),
      });
      if (res.ok) {
        toast.success('文件夹已重命名');
        fetchFolders();
      } else {
        const data = await res.json();
        toast.error(data.error || '重命名失败');
      }
    } catch { toast.error('重命名失败'); }
  };

  const deleteFolder = async (id: string) => {
    if (!confirm('确定删除此文件夹？')) return;
    try {
      const res = await fetch(`/api/media/folders/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast.success('文件夹已删除');
        if (selectedFolderId === id) setSelectedFolderId(null);
        fetchFolders();
      } else {
        const data = await res.json();
        toast.error(data.error || '删除失败');
      }
    } catch { toast.error('删除失败'); }
  };

  // ========== Selection ==========

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === media.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(media.map(m => m.id)));
    }
  };

  // ========== Detail Dialog ==========

  const openDetailDialog = (item: MediaItem) => {
    setSelectedMedia(item);
    setEditAltText(item.altText || '');
    setEditDescription(item.description || '');
    setEditFolderId(item.folderId || '__root__');
  };

  const saveDetailChanges = async () => {
    if (!selectedMedia) return;
    setDetailSaving(true);
    try {
      const folderIdValue = editFolderId === '__root__' ? null : editFolderId;
      const res = await fetch(`/api/media/${selectedMedia.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          altText: editAltText,
          description: editDescription,
          folderId: folderIdValue,
        }),
      });
      if (res.ok) {
        toast.success('已保存');
        fetchMedia();
        fetchFolders();
        // Update local selected media
        const updated = await res.json();
        setSelectedMedia(updated);
      } else {
        toast.error('保存失败');
      }
    } catch { toast.error('保存失败'); }
    setDetailSaving(false);
  };

  // ========== Reference Count ==========

  // Simple check: how many articles reference this media URL
  const getReferenceCount = (item: MediaItem) => {
    // We'll show this info in the detail dialog. For now, return a placeholder
    // The actual count would require checking article coverImage and content fields
    return null;
  };

  // ========== Breadcrumb ==========

  const breadcrumb = getFolderBreadcrumb(flatFolders, selectedFolderId);

  // ========== Loading ==========

  const activeItem = isGalleryMode ? 'gallery' : 'attachments';

  if (status === 'loading' || loading) {
    return (
      <AdminLayoutInner activeItem={activeItem}>
        <div className="p-4 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <div className="animate-pulse bg-zinc-800 rounded h-6 w-32 mb-2" />
              <div className="animate-pulse bg-zinc-800 rounded h-4 w-48" />
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden">
                <div className="aspect-square bg-zinc-800 animate-pulse" />
                <div className="p-2">
                  <div className="animate-pulse bg-zinc-800 rounded h-3 w-3/4 mb-1" />
                  <div className="animate-pulse bg-zinc-800 rounded h-2 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </AdminLayoutInner>
    );
  }

  return (
    <AdminLayoutInner activeItem={activeItem}>
      {/* Header */}
      <div className="sticky top-0 z-30 bg-zinc-900/80 backdrop-blur-xl border-b border-zinc-800 px-4 md:px-8 py-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{isGalleryMode ? '图库' : '媒体管理'}</h1>
          <p className="text-zinc-400 text-sm hidden sm:block">{isGalleryMode ? '浏览和管理图片资源' : '上传和管理网站媒体文件'}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={() => setShowFolderDialog(true)} className="gap-2 bg-zinc-800 hover:bg-zinc-700 text-white text-sm border border-zinc-700">
            <FolderPlus className="h-4 w-4" />
            <span className="hidden sm:inline">新建文件夹</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={e => handleUpload(e.target.files)}
            accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.zip"
          />
          <Button onClick={() => fileInputRef.current?.click()} disabled={uploading} className="gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm relative">
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span className="hidden sm:inline">{uploading && uploadProgress ? `${uploadProgress.current}/${uploadProgress.total}` : '上传文件'}</span><span className="sm:hidden">上传</span>
          </Button>
        </div>
      </div>

      {/* Drop zone - hidden in gallery mode */}
      {!isGalleryMode && (
        <div
          className={`mx-4 md:mx-8 mt-4 border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${uploading ? 'border-emerald-500/50 bg-emerald-500/5' : 'border-zinc-800 hover:border-emerald-500/50'}`}
          onClick={() => !uploading && fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); e.currentTarget.classList.add('border-emerald-500/50', 'bg-emerald-500/5'); }}
          onDragLeave={e => { e.currentTarget.classList.remove('border-emerald-500/50', 'bg-emerald-500/5'); }}
          onDrop={e => { e.preventDefault(); e.currentTarget.classList.remove('border-emerald-500/50', 'bg-emerald-500/5'); handleUpload(e.dataTransfer.files); }}
        >
          {uploading && uploadProgress ? (
            <>
              <div className="w-12 h-12 mx-auto mb-3 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
              <p className="text-emerald-400 text-sm font-medium">正在上传: {uploadProgress.fileName}</p>
              <p className="text-zinc-400 text-xs mt-1">{uploadProgress.current} / {uploadProgress.total} 个文件</p>
              <div className="w-48 h-1.5 bg-zinc-800 rounded-full mx-auto mt-3 overflow-hidden">
                <div className="h-full bg-emerald-500 rounded-full transition-all duration-300" style={{ width: `${(uploadProgress.current / uploadProgress.total) * 100}%` }} />
              </div>
            </>
          ) : (
            <>
              <Upload className="h-8 w-8 mx-auto text-zinc-600 mb-2" />
              <p className="text-zinc-400 text-sm">拖拽文件到此处或点击上传</p>
              <p className="text-zinc-600 text-xs mt-1">
                支持图片、视频、音频、文档等文件
                {selectedFolderId && <span className="text-emerald-500/80 ml-1">→ 将上传到当前文件夹</span>}
              </p>
            </>
          )}
        </div>
      )}

      <div className="p-4 md:p-8 flex gap-6">
        {/* ===== Folder Sidebar ===== */}
        <div className="hidden lg:block w-56 shrink-0">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="px-3 py-2.5 border-b border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">文件夹</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6 text-zinc-500 hover:text-emerald-400"
                onClick={() => setShowFolderDialog(true)}
                title="新建文件夹"
              >
                <FolderPlus className="h-3.5 w-3.5" />
              </Button>
            </div>
            <ScrollArea className="max-h-[calc(100vh-16rem)]">
              <div className="p-2 space-y-0.5">
                {/* All files option */}
                <button
                  onClick={() => setSelectedFolderId(null)}
                  className={`w-full flex items-center gap-2 py-1.5 px-2 rounded-md text-xs font-medium transition-colors ${
                    selectedFolderId === null ? 'bg-emerald-500/10 text-emerald-400' : 'text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-200'
                  }`}
                >
                  <Images className="h-4 w-4 shrink-0" />
                  <span className="flex-1 text-left truncate">全部文件</span>
                </button>
                <Separator className="bg-zinc-800 my-1" />
                {folders.map(folder => (
                  <FolderTreeItem
                    key={folder.id}
                    folder={folder}
                    depth={0}
                    selectedFolderId={selectedFolderId}
                    onSelect={setSelectedFolderId}
                    onRename={renameFolder}
                    onDelete={deleteFolder}
                  />
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>

        {/* ===== Main Content ===== */}
        <div className="flex-1 min-w-0">
          {/* Breadcrumb */}
          {breadcrumb.length > 0 && (
            <div className="flex items-center gap-1 mb-4 text-sm flex-wrap">
              <button
                onClick={() => setSelectedFolderId(null)}
                className="text-zinc-400 hover:text-emerald-400 transition-colors"
              >
                全部文件
              </button>
              {breadcrumb.map((crumb, idx) => (
                <div key={crumb.id} className="flex items-center gap-1">
                  <ChevronRight className="h-3.5 w-3.5 text-zinc-600" />
                  {idx === breadcrumb.length - 1 ? (
                    <span className="text-emerald-400 font-medium">{crumb.name}</span>
                  ) : (
                    <button
                      onClick={() => setSelectedFolderId(crumb.id)}
                      className="text-zinc-400 hover:text-emerald-400 transition-colors"
                    >
                      {crumb.name}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-wrap gap-3 mb-4">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
              <Input value={searchQuery} onChange={e => setSearchQuery(e.target.value)} placeholder="搜索文件..." className="pl-10 bg-zinc-900 border-zinc-800 text-white" />
            </div>
            <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-3 py-2 text-sm">
              <option value="all">全部类型</option>
              <option value="image">图片</option>
              <option value="video">视频</option>
              <option value="audio">音频</option>
              <option value="document">文档</option>
            </select>
            <div className="flex border border-zinc-800 rounded-md overflow-hidden">
              <button onClick={() => setViewMode('grid')} className={`p-2 ${viewMode === 'grid' ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}><Grid3X3 className="h-4 w-4" /></button>
              <button onClick={() => setViewMode('list')} className={`p-2 ${viewMode === 'list' ? 'bg-zinc-800 text-white' : 'text-zinc-400'}`}><List className="h-4 w-4" /></button>
            </div>

            {/* Grid size toggle */}
            {viewMode === 'grid' && (
              <div className="flex border border-zinc-800 rounded-md overflow-hidden">
                <button onClick={() => setGridSize('small')} className={`p-2 ${gridSize === 'small' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="小缩略图">
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button onClick={() => setGridSize('medium')} className={`p-2 ${gridSize === 'medium' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="中缩略图">
                  <Columns3 className="h-4 w-4" />
                </button>
                <button onClick={() => setGridSize('large')} className={`p-2 ${gridSize === 'large' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'}`} title="大缩略图">
                  <Square className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Select All checkbox */}
            {media.length > 0 && (
              <label className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer select-none">
                <Checkbox
                  checked={selectedIds.size === media.length && media.length > 0}
                  onCheckedChange={toggleSelectAll}
                  className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                />
                全选
              </label>
            )}
          </div>

          {/* Date range filter and storage indicator */}
          <div className="flex flex-wrap gap-3 mb-6 items-center">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-zinc-500" />
              <input
                type="date"
                value={dateRange.start}
                onChange={e => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-2 py-1.5 text-xs"
                placeholder="开始日期"
              />
              <span className="text-zinc-600 text-xs">至</span>
              <input
                type="date"
                value={dateRange.end}
                onChange={e => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="rounded-md bg-zinc-900 border border-zinc-800 text-white px-2 py-1.5 text-xs"
                placeholder="结束日期"
              />
              {(dateRange.start || dateRange.end) && (
                <button
                  onClick={() => setDateRange({ start: '', end: '' })}
                  className="text-xs text-zinc-500 hover:text-zinc-300 px-1.5 py-1 rounded hover:bg-zinc-800"
                >
                  清除
                </button>
              )}
            </div>
            <div className="flex-1" />
            {/* Storage usage indicator */}
            <div className="flex items-center gap-2 text-xs text-zinc-400">
              <HardDrive className="h-3.5 w-3.5" />
              <span>{formatSize(storageInfo.totalSize)}</span>
              <span className="text-zinc-600">/</span>
              <span className="text-zinc-500">{formatSize(storageInfo.maxStorage)}</span>
              <div className="w-24 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    storageInfo.usedPercent > 80 ? 'bg-red-500' : storageInfo.usedPercent > 60 ? 'bg-amber-500' : 'bg-emerald-500'
                  }`}
                  style={{ width: `${storageInfo.usedPercent}%` }}
                />
              </div>
              <span className="text-zinc-500">{storageInfo.usedPercent.toFixed(1)}%</span>
            </div>
          </div>

          {/* Batch Action Toolbar */}
          <AnimatePresence>
            {selectedIds.size > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="mb-4 flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-4 py-2.5"
              >
                <CheckSquare className="h-4 w-4 text-emerald-400" />
                <span className="text-sm font-medium text-emerald-400">已选择 {selectedIds.size} 个文件</span>
                <div className="flex-1" />
                <Button variant="ghost" size="sm" onClick={batchCopyUrls} className="gap-1.5 text-zinc-300 hover:text-white text-xs">
                  <Copy className="h-3.5 w-3.5" />复制链接
                </Button>
                <Button variant="ghost" size="sm" onClick={() => { setBatchMoveFolderId(''); setShowBatchMoveDialog(true); }} className="gap-1.5 text-zinc-300 hover:text-white text-xs">
                  <Move className="h-3.5 w-3.5" />移动到
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowBatchDeleteDialog(true)} className="gap-1.5 text-red-400 hover:text-red-300 text-xs">
                  <Trash2 className="h-3.5 w-3.5" />批量删除
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setSelectedIds(new Set())} className="text-zinc-500 hover:text-zinc-300 text-xs">
                  取消选择
                </Button>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ===== Gallery Mode: Album View (no folder selected) ===== */}
          {isGalleryMode && !selectedFolderId ? (
            <>
              {folders.length === 0 && galleryImages.length === 0 ? (
                <div className="text-center py-16 text-zinc-500">
                  <ImageIcon className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">暂无图片</p>
                  <p className="text-sm">上传图片后，将在此处展示图库</p>
                </div>
              ) : (
                <>
                  {/* Root-level images (not in any folder) */}
                  {galleryImages.length > 0 && (
                    <div className="mb-8">
                      <div className="flex items-center gap-2 mb-4">
                        <ImagePlus className="h-4 w-4 text-emerald-400" />
                        <h2 className="text-sm font-semibold text-zinc-300">未分类图片</h2>
                        <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-[10px]">{galleryImages.length}</Badge>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                        {galleryImages.map((item, idx) => (
                          <motion.div
                            key={item.id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.03 }}
                            className="group cursor-pointer relative rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all"
                            onClick={() => openLightbox(item)}
                          >
                            <div className="aspect-[4/3] overflow-hidden">
                              <img
                                src={resolveMediaUrl(item.thumbUrl || item.url)}
                                alt={item.altText || item.name}
                                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                              />
                            </div>
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                            <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                              <p className="text-xs font-medium text-white truncate">{item.originalName}</p>
                              {item.width && item.height && (
                                <p className="text-[10px] text-white/60">{item.width} × {item.height}</p>
                              )}
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* Album cards */}
                  {folders.length > 0 && (
                    <div>
                      <div className="flex items-center gap-2 mb-4">
                        <Folder className="h-4 w-4 text-emerald-400" />
                        <h2 className="text-sm font-semibold text-zinc-300">相册</h2>
                        <Badge variant="secondary" className="bg-zinc-800 text-zinc-400 text-[10px]">{folders.length}</Badge>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                        {folders.map(folder => (
                          <AlbumCard
                            key={folder.id}
                            folder={folder}
                            onClick={() => setSelectedFolderId(folder.id)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          ) : isGalleryMode ? (
            /* ===== Gallery Mode: Masonry Grid (folder selected) ===== */
            <>
              {galleryImages.length === 0 ? (
                <div className="text-center py-16 text-zinc-500">
                  <ImageIcon className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">此文件夹暂无图片</p>
                  <p className="text-sm">上传图片后，将在此处展示</p>
                </div>
              ) : (
                <div className="columns-2 sm:columns-3 md:columns-4 gap-3 space-y-3">
                  {galleryImages.map((item, idx) => (
                    <motion.div
                      key={item.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.03 }}
                      className="break-inside-avoid group cursor-pointer relative rounded-xl overflow-hidden bg-zinc-900 border border-zinc-800 hover:border-zinc-700 transition-all"
                      onClick={() => openLightbox(item)}
                    >
                      <img
                        src={resolveMediaUrl(item.thumbUrl || item.url)}
                        alt={item.altText || item.name}
                        className="w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        style={{ aspectRatio: item.width && item.height ? `${item.width}/${item.height}` : '4/3' }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                      <div className="absolute bottom-0 left-0 right-0 p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <p className="text-xs font-medium text-white truncate">{item.originalName}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          {item.width && item.height && (
                            <span className="text-[10px] text-white/60">{item.width} × {item.height}</span>
                          )}
                          <span className="text-[10px] text-white/60">{formatSize(item.size)}</span>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </>
          ) : (
            /* ===== Normal Mode: Grid/List ===== */
            <>
              {media.length === 0 ? (
                <div className="text-center py-16 text-zinc-500">
                  <FolderOpen className="h-12 w-12 mx-auto mb-4 opacity-30" />
                  <p className="text-lg font-medium">暂无媒体文件</p>
                  <p className="text-sm">点击"上传文件"或拖拽文件到上传区域</p>
                </div>
              ) : viewMode === 'grid' ? (
                <div className={`grid ${gridSizeClasses}`}>
                  {filteredMedia.map((item, idx) => (
                    <motion.div key={item.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.02 }}>
                      <Card className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors cursor-pointer group relative ${selectedIds.has(item.id) ? 'ring-2 ring-emerald-500 border-emerald-500/50' : ''}`}>
                        {/* Selection checkbox */}
                        <div
                          className="absolute top-2 left-2 z-10"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={selectedIds.has(item.id)}
                            onCheckedChange={() => toggleSelect(item.id)}
                            className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity [&[data-state=checked]]:opacity-100"
                          />
                        </div>
                        <CardContent className="p-2" onClick={() => openDetailDialog(item)}>
                          <div className="aspect-square rounded-lg bg-zinc-800 flex items-center justify-center overflow-hidden mb-2">
                            {isImage(item.mimeType) ? (
                              <img src={resolveMediaUrl(item.thumbUrl || item.url)} alt={item.altText || item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            ) : getFileIcon(item.mimeType)}
                          </div>
                          <p className="text-xs font-medium truncate">{item.originalName}</p>
                          <div className="flex items-center gap-1 text-[10px] text-zinc-500">
                            <span>{formatSize(item.size)}</span>
                            {item.width && item.height && <span>· {item.width}×{item.height}</span>}
                          </div>
                          {/* Hover overlay with quick actions */}
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 rounded-lg">
                            <button
                              onClick={(e) => { e.stopPropagation(); copyUrl(item.url); }}
                              className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                              title="复制链接"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            {isImage(item.mimeType) && (
                              <button
                                onClick={(e) => { e.stopPropagation(); openLightbox(item); }}
                                className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-white transition-colors"
                                title="预览"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredMedia.map((item, idx) => (
                    <Card key={item.id} className={`bg-zinc-900 border-zinc-800 hover:border-zinc-700 transition-colors ${selectedIds.has(item.id) ? 'ring-2 ring-emerald-500 border-emerald-500/50' : ''}`}>
                      <CardContent className="p-3 flex items-center gap-3">
                        <div onClick={(e) => e.stopPropagation()}>
                          <Checkbox
                            checked={selectedIds.has(item.id)}
                            onCheckedChange={() => toggleSelect(item.id)}
                            className="border-zinc-600 data-[state=checked]:bg-emerald-600 data-[state=checked]:border-emerald-600"
                          />
                        </div>
                        <div
                          className="w-12 h-12 rounded-lg bg-zinc-800 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer"
                          onClick={() => openDetailDialog(item)}
                        >
                          {isImage(item.mimeType) ? (
                            <img src={resolveMediaUrl(item.thumbUrl || item.url)} alt="" className="w-full h-full object-cover" />
                          ) : getFileIcon(item.mimeType)}
                        </div>
                        <div className="flex-1 min-w-0 cursor-pointer" onClick={() => openDetailDialog(item)}>
                          <p className="text-sm font-medium truncate">{item.originalName}</p>
                          <p className="text-xs text-zinc-500">{formatSize(item.size)} · {item.mimeType} · {new Date(item.createdAt).toLocaleDateString('zh-CN')}</p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button variant="ghost" size="sm" onClick={() => copyUrl(item.url)} className="text-zinc-400 h-8 w-8 p-0"><Copy className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => window.open(item.url, '_blank')} className="text-zinc-400 h-8 w-8 p-0"><ExternalLink className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="sm" onClick={() => deleteMedia(item.id)} className="text-zinc-400 hover:text-red-400 h-8 w-8 p-0"><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* ===== Create Folder Dialog ===== */}
      <Dialog open={showFolderDialog} onOpenChange={setShowFolderDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>新建文件夹</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">文件夹名称</label>
              <Input
                value={newFolderName}
                onChange={e => setNewFolderName(e.target.value)}
                placeholder="输入文件夹名称"
                className="bg-zinc-800 border-zinc-700 text-white"
                onKeyDown={e => { if (e.key === 'Enter') createFolder(); }}
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1.5 block">父文件夹（可选）</label>
              <Select value={newFolderParent} onValueChange={setNewFolderParent}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="根目录" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectItem value="">根目录</SelectItem>
                  {flatFolders.map(f => (
                    <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowFolderDialog(false)} className="text-zinc-400">取消</Button>
            <Button onClick={createFolder} className="bg-emerald-600 hover:bg-emerald-700 text-white">创建</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Batch Delete Confirmation Dialog ===== */}
      <AlertDialog open={showBatchDeleteDialog} onOpenChange={setShowBatchDeleteDialog}>
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>确认批量删除</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              确定要删除选中的 {selectedIds.size} 个文件吗？此操作不可撤销。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700">取消</AlertDialogCancel>
            <AlertDialogAction onClick={batchDelete} className="bg-red-600 hover:bg-red-700 text-white">确认删除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Batch Move Dialog ===== */}
      <Dialog open={showBatchMoveDialog} onOpenChange={setShowBatchMoveDialog}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-sm">
          <DialogHeader>
            <DialogTitle>移动到文件夹</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-zinc-400">将 {selectedIds.size} 个文件移动到：</p>
            <Select value={batchMoveFolderId} onValueChange={setBatchMoveFolderId}>
              <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                <SelectValue placeholder="选择目标文件夹" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                <SelectItem value="__root__">根目录（无文件夹）</SelectItem>
                {flatFolders.map(f => (
                  <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setShowBatchMoveDialog(false)} className="text-zinc-400">取消</Button>
            <Button onClick={batchMove} disabled={!batchMoveFolderId} className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5">
              <ArrowRight className="h-3.5 w-3.5" />移动
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Enhanced Media Detail Dialog (hidden in gallery mode) ===== */}
      {!isGalleryMode && (
      <Dialog open={!!selectedMedia} onOpenChange={(open) => { if (!open) setSelectedMedia(null); }}>
        <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-lg max-h-[90vh] overflow-y-auto">
          {selectedMedia && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>文件详情</span>
                  <Button variant="ghost" size="icon" onClick={() => setSelectedMedia(null)} className="h-8 w-8"><X className="h-4 w-4" /></Button>
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-5 pt-2">
                {/* Image Preview */}
                {isImage(selectedMedia.mimeType) && (
                  <div className="rounded-lg overflow-hidden bg-zinc-800 max-h-64">
                    <img src={resolveMediaUrl(selectedMedia.url)} alt={selectedMedia.altText || ''} className="w-full h-full object-contain" />
                  </div>
                )}

                {/* Basic Info */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-zinc-400">文件名</span><span className="text-right truncate ml-4 max-w-[250px]">{selectedMedia.originalName}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-400">类型</span><span>{selectedMedia.mimeType}</span></div>
                  <div className="flex justify-between"><span className="text-zinc-400">大小</span><span>{formatSize(selectedMedia.size)}</span></div>
                  {selectedMedia.width && selectedMedia.height && (
                    <div className="flex justify-between"><span className="text-zinc-400">尺寸</span><span>{selectedMedia.width} × {selectedMedia.height} px</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-zinc-400">上传时间</span><span>{new Date(selectedMedia.createdAt).toLocaleString('zh-CN')}</span></div>
                  <div className="flex justify-between items-center">
                    <span className="text-zinc-400">URL</span>
                    <div className="flex items-center gap-1">
                      <span className="text-xs text-emerald-400 truncate max-w-[200px]">{selectedMedia.url}</span>
                      <Button variant="ghost" size="sm" onClick={() => copyUrl(selectedMedia.url)} className="h-6 w-6 p-0"><Copy className="h-3 w-3" /></Button>
                    </div>
                  </div>
                </div>

                <Separator className="bg-zinc-800" />

                {/* Editable Fields */}
                <div className="space-y-4">
                  <div>
                    <label className="text-xs text-zinc-400 mb-1.5 block">替代文本 (Alt Text)</label>
                    <Input
                      value={editAltText}
                      onChange={e => setEditAltText(e.target.value)}
                      placeholder="描述图片内容，有助于无障碍访问和SEO"
                      className="bg-zinc-800 border-zinc-700 text-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 mb-1.5 block">描述</label>
                    <Textarea
                      value={editDescription}
                      onChange={e => setEditDescription(e.target.value)}
                      placeholder="添加文件描述..."
                      className="bg-zinc-800 border-zinc-700 text-white text-sm min-h-[80px] resize-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 mb-1.5 block">所属文件夹</label>
                    <Select value={editFolderId} onValueChange={setEditFolderId}>
                      <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white text-sm">
                        <SelectValue placeholder="选择文件夹" />
                      </SelectTrigger>
                      <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                        <SelectItem value="__root__">根目录（无文件夹）</SelectItem>
                        {flatFolders.map(f => (
                          <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Reference Info */}
                {getReferenceCount(selectedMedia) !== null && (
                  <div className="flex items-center gap-2 text-xs text-zinc-500">
                    <FileText className="h-3.5 w-3.5" />
                    <span>被 {getReferenceCount(selectedMedia)} 篇文章引用</span>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2 flex-wrap">
                  {isImage(selectedMedia.mimeType) && (
                    <Button
                      onClick={() => toast.info('图片裁剪/编辑功能即将上线')}
                      className="gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white text-sm"
                    >
                      <Crop className="h-3.5 w-3.5" />裁剪编辑
                    </Button>
                  )}
                  <Button
                    onClick={saveDetailChanges}
                    disabled={detailSaving}
                    className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
                  >
                    {detailSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    保存修改
                  </Button>
                  <Button onClick={() => window.open(selectedMedia.url, '_blank')} className="gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white text-sm">
                    <ExternalLink className="h-3.5 w-3.5" />查看原图
                  </Button>
                  <Button onClick={() => { deleteMedia(selectedMedia.id); }} variant="destructive" className="gap-1.5 text-sm">
                    <Trash2 className="h-3.5 w-3.5" />删除
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
      )}
      {/* ===== Gallery Lightbox ===== */}
      <GalleryLightbox
        images={galleryImages}
        currentIndex={lightboxIndex}
        isOpen={lightboxOpen}
        onClose={() => setLightboxOpen(false)}
        onIndexChange={setLightboxIndex}
        onDelete={async (id: string) => {
          try {
            const res = await fetch(`/api/media/${id}`, { method: 'DELETE' });
            if (res.ok) { toast.success('已删除'); fetchMedia(); fetchFolders(); }
            else toast.error('删除失败');
          } catch { toast.error('删除失败'); }
        }}
      />
    </AdminLayoutInner>
  );
}

// ========== Export with Suspense boundary for useSearchParams ==========

export default function MediaPage() {
  return (
    <Suspense fallback={
      <AdminLayoutInner activeItem="attachments">
        <div className="min-h-screen bg-zinc-950 flex items-center justify-center">
          <div className="animate-spin w-10 h-10 border-2 border-emerald-500 border-t-transparent rounded-full" />
        </div>
      </AdminLayoutInner>
    }>
      <MediaPageInner />
    </Suspense>
  );
}
