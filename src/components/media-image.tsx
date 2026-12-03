'use client';

import { useState } from 'react';
import { resolveMediaUrl } from '@/lib/media-url';

interface MediaImageProps {
  src: string | null | undefined;
  alt: string;
  fallback?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  onClick?: () => void;
}

/**
 * A wrapper around <img> that resolves media URLs and provides fallback handling.
 * Uses the resolveMediaUrl utility to handle relative/absolute/empty URLs.
 */
export function MediaImage({
  src,
  alt,
  fallback,
  className = '',
  loading = 'lazy',
  onClick,
}: MediaImageProps) {
  const [error, setError] = useState(false);
  const resolvedSrc = resolveMediaUrl(error ? null : src, fallback);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      loading={loading}
      onClick={onClick}
      onError={() => setError(true)}
    />
  );
}

/**
 * A component that renders a cover image with proper fallback.
 * Shows a gradient placeholder when no image is available.
 */
interface CoverImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  containerClassName?: string;
  fallbackIcon?: React.ReactNode;
}

export function CoverImage({
  src,
  alt,
  className = '',
  containerClassName = '',
  fallbackIcon,
}: CoverImageProps) {
  const [error, setError] = useState(false);
  const hasImage = src && src.trim() !== '' && !error;

  if (!hasImage) {
    return (
      <div className={`bg-gradient-to-br from-emerald-500/5 to-teal-500/5 flex items-center justify-center ${containerClassName}`}>
        {fallbackIcon || (
          <svg className="w-10 h-10 text-emerald-500/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolveMediaUrl(src)}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setError(true)}
    />
  );
}
