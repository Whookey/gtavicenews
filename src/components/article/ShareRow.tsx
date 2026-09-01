'use client';

import { useState } from 'react';
import { Link2, Check } from 'lucide-react';

/**
 * Share controls.
 *
 * Two affordances, not eight. A row of a dozen network buttons is a relic —
 * on mobile the OS share sheet covers every destination, and on desktop
 * essentially all of this site's sharing goes to X or a pasted link.
 */
export default function ShareRow({
  url,
  title,
  labels,
}: {
  url: string;
  title: string;
  labels: { share: string; x: string; copy: string; copied: string };
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard access is denied in some embedded contexts; the URL is in
      // the address bar regardless, so there is nothing useful to report.
    }
  }

  async function share() {
    // The native sheet where it exists — it is faster and reaches every app
    // the reader actually uses.
    if (typeof navigator !== 'undefined' && 'share' in navigator) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // A dismissed sheet throws; that is a cancel, not an error.
        return;
      }
    }
    void copy();
  }

  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(url)}`;

  return (
    <div className="mt-10 pt-5 border-t border-border flex items-center gap-2 flex-wrap">
      <span className="text-step--1 font-semibold text-ink-2 mr-1">{labels.share}</span>

      <a href={xHref} target="_blank" rel="noopener noreferrer" className="btn" aria-label={labels.x}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.9 2H22l-7.3 8.3L23.3 22h-6.8l-5.3-6.9L5.1 22H2l7.8-8.9L1 2h6.9l4.8 6.4L18.9 2Zm-1.1 18h1.7L7.3 3.8H5.5L17.8 20Z" />
        </svg>
        X
      </a>

      <button type="button" onClick={copy} className="btn">
        {copied ? <Check size={14} /> : <Link2 size={14} />}
        {copied ? labels.copied : labels.copy}
      </button>

      <button type="button" onClick={share} className="btn sm:hidden">
        {labels.share}
      </button>
    </div>
  );
}
