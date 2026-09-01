'use client';

import { useEffect, useRef } from 'react';

/**
 * Counts a read.
 *
 * Deliberately client-side and delayed. Counting on the server would count
 * every crawler, every prefetch and every ISR regeneration; the numbers then
 * feed the trending module and the refresh priority queue, so inflating them
 * corrupts editorial decisions, not just a vanity metric.
 *
 * Four seconds is the bar for "someone actually opened this", and the
 * visibility check drops prefetched pages that were never brought to the
 * front. The endpoint filters known bot user-agents on top.
 */
export default function ViewBeacon({ articleId }: { articleId: string }) {
  const sent = useRef(false);

  useEffect(() => {
    if (sent.current) return;

    const timer = setTimeout(() => {
      if (sent.current || document.visibilityState !== 'visible') return;
      sent.current = true;

      const body = JSON.stringify({ articleId });

      // sendBeacon survives the page being closed mid-flight, which a fetch
      // does not — without it every reader who leaves quickly is uncounted.
      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/views', new Blob([body], { type: 'application/json' }));
      } else {
        void fetch('/api/views', {
          method: 'POST',
          body,
          headers: { 'content-type': 'application/json' },
          keepalive: true,
        }).catch(() => { /* a lost view is not worth surfacing */ });
      }
    }, 4000);

    return () => clearTimeout(timer);
  }, [articleId]);

  return null;
}
