'use client';

import { useState } from 'react';
import { Share2, Twitter, Link2, Check, QrCode, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { toast } from 'sonner';

interface ShareDropdownProps {
  title: string;
  url?: string;
  variant?: 'ghost' | 'outline' | 'default';
  size?: 'sm' | 'default' | 'icon';
  className?: string;
}

export function ShareDropdown({ title, url, variant = 'ghost', size = 'sm', className = '' }: ShareDropdownProps) {
  const [linkCopied, setLinkCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const shareUrl = url || (typeof window !== 'undefined' ? window.location.href : '');

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setLinkCopied(true);
    toast.success('链接已复制');
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleShareTwitter = () => {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`,
      '_blank',
      'width=600,height=400'
    );
  };

  const handleShareWeibo = () => {
    const text = `${title} ${shareUrl}`;
    window.open(
      `https://service.weibo.com/share/share.php?title=${encodeURIComponent(text)}`,
      '_blank',
      'width=600,height=400'
    );
  };

  // Simple QR code using a public API (free, no key needed)
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(shareUrl)}&bgcolor=ffffff&color=059669`;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size={size} className={`gap-1.5 ${className}`}>
            <Share2 className="h-3.5 w-3.5" />
            {size !== 'icon' && <span>分享</span>}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={handleShareTwitter} className="gap-2.5 cursor-pointer">
            <Twitter className="h-4 w-4 text-sky-500" />
            分享到 Twitter
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleShareWeibo} className="gap-2.5 cursor-pointer">
            <Share2 className="h-4 w-4 text-red-500" />
            分享到微博
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleCopyLink} className="gap-2.5 cursor-pointer">
            {linkCopied ? (
              <Check className="h-4 w-4 text-emerald-500" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            {linkCopied ? '已复制' : '复制链接'}
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setQrOpen(true)} className="gap-2.5 cursor-pointer">
            <QrCode className="h-4 w-4" />
            二维码
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* QR Code Dialog */}
      <Dialog open={qrOpen} onOpenChange={setQrOpen}>
        <DialogContent className="sm:max-w-sm p-6">
          <DialogTitle className="sr-only">二维码</DialogTitle>
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center justify-between w-full">
              <h3 className="font-semibold text-lg">扫码分享</h3>
              <button onClick={() => setQrOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-3 bg-white rounded-xl shadow-inner">
              <img
                src={qrCodeUrl}
                alt="QR Code"
                width={180}
                height={180}
                className="rounded-lg"
                loading="lazy"
              />
            </div>
            <p className="text-sm text-muted-foreground text-center line-clamp-2">{title}</p>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
