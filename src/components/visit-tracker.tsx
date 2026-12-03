'use client';

import { useEffect, useRef } from 'react';

/**
 * Client-side visit tracker component.
 * Sends a POST request to /api/analytics/track on page load
 * to record visits with client-side context (sessionId, etc.).
 */
export function VisitTracker() {
  const trackedRef = useRef(false);

  useEffect(() => {
    // Only track once per page load
    if (trackedRef.current) return;
    trackedRef.current = true;

    // Generate or retrieve a session ID for this browser session
    let sessionId = sessionStorage.getItem('_vsid');
    if (!sessionId) {
      sessionId = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      sessionStorage.setItem('_vsid', sessionId);
    }

    // Send tracking data
    const trackVisit = async () => {
      try {
        await fetch('/api/analytics/track', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            path: window.location.pathname,
            referer: document.referrer || null,
            sessionId,
          }),
        });
      } catch {
        // Silently ignore tracking errors
      }
    };

    // Use requestIdleCallback if available, otherwise setTimeout
    if ('requestIdleCallback' in window) {
      (window as unknown as { requestIdleCallback: (cb: () => void) => void }).requestIdleCallback(trackVisit);
    } else {
      setTimeout(trackVisit, 100);
    }
  }, []);

  return null; // This component renders nothing
}
