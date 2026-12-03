/**
 * Media URL utility - resolves image URLs for proper display on frontend.
 * 
 * Handles:
 * - Absolute URLs (http/https) -> return as-is
 * - Relative URLs (/uploads/xxx) -> prepend site_url from config or current origin
 * - Empty/missing URLs -> return placeholder
 */

// Placeholder image for missing images
const PLACEHOLDER_IMAGE = '/logo.svg';

// Cached site URL from config
let cachedSiteUrl: string | null = null;

/**
 * Fetch site_url from site config (cached)
 */
async function getSiteUrl(): Promise<string> {
  if (cachedSiteUrl !== null) return cachedSiteUrl;
  
  try {
    const res = await fetch('/api/site-config');
    if (res.ok) {
      const config = await res.json();
      cachedSiteUrl = config.site_url || '';
      return cachedSiteUrl;
    }
  } catch {
    // Ignore fetch errors
  }
  
  cachedSiteUrl = '';
  return '';
}

/**
 * Resolve a media URL for display on the frontend.
 * 
 * @param url - The URL to resolve (can be absolute, relative, or empty)
 * @param fallback - Optional custom fallback URL
 * @returns The resolved URL
 */
export function resolveMediaUrl(url: string | null | undefined, fallback?: string): string {
  if (!url || url.trim() === '') {
    return fallback || PLACEHOLDER_IMAGE;
  }
  
  const trimmed = url.trim();
  
  // Already absolute URL - return as-is
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  
  // Protocol-relative URL - return as-is (browser will use current protocol)
  if (trimmed.startsWith('//')) {
    return trimmed;
  }
  
  // Data URI - return as-is
  if (trimmed.startsWith('data:')) {
    return trimmed;
  }
  
  // Relative URL starting with / - just return as-is for now
  // The browser will resolve it relative to the current origin
  // If behind proxy/FRP, the relative URL will work correctly
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  
  // Other relative paths - prepend /
  return `/${trimmed}`;
}

/**
 * Resolve a media URL asynchronously, checking site_url config.
 * Use this for server-side rendering or when you need the full URL.
 */
export async function resolveMediaUrlAsync(url: string | null | undefined, fallback?: string): Promise<string> {
  if (!url || url.trim() === '') {
    return fallback || PLACEHOLDER_IMAGE;
  }
  
  const trimmed = url.trim();
  
  // Already absolute URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  
  if (trimmed.startsWith('//') || trimmed.startsWith('data:')) {
    return trimmed;
  }
  
  // Get site URL from config
  const siteUrl = await getSiteUrl();
  
  if (siteUrl && trimmed.startsWith('/')) {
    return `${siteUrl}${trimmed}`;
  }
  
  if (siteUrl) {
    return `${siteUrl}/${trimmed}`;
  }
  
  // No site_url configured, return as relative path
  return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
}

/**
 * Check if a URL is a valid image URL
 */
export function isValidImageUrl(url: string | null | undefined): boolean {
  if (!url || url.trim() === '') return false;
  const trimmed = url.trim();
  return trimmed.startsWith('http://') || 
         trimmed.startsWith('https://') || 
         trimmed.startsWith('/') || 
         trimmed.startsWith('data:') ||
         trimmed.startsWith('//');
}
