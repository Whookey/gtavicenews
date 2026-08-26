'use client';

import { useEffect, useRef } from 'react';

/**
 * One AdSense display unit.
 *
 * The loader script lives in the root layout, but a loader on its own earns
 * nothing: without an <ins> element AdSense only serves whatever Auto ads the
 * dashboard decides to inject, in places nobody chose. These units are the
 * placements we control.
 *
 * Slot ids come from the AdSense dashboard and differ per placement, so they
 * are configuration rather than code. When a slot id is missing the component
 * renders nothing at all — an empty reserved box on every article looks broken
 * and costs reader trust for no revenue.
 */

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? 'ca-pub-6022163568235763';

interface AdSlotProps {
  /** Dashboard slot id. Falsy -> nothing renders. */
  slot?: string;
  /** Screen-reader/visual label above the unit. Required by most ad policies. */
  label?: string;
  className?: string;
}

export default function AdSlot({ slot, label = 'Advertisement', className = '' }: AdSlotProps) {
  const pushed = useRef(false);

  useEffect(() => {
    if (!slot || pushed.current) return;
    pushed.current = true;
    try {
      // The array is created by the loader script; pushing an empty object is
      // how AdSense is told to fill the <ins> that was just mounted.
      ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle ||= []).push({});
    } catch {
      // A blocked or failed loader must never take the article down with it.
    }
  }, [slot]);

  if (!slot) return null;

  return (
    <aside className={`my-10 ${className}`} aria-label={label}>
      <p className="font-mono text-[0.6rem] tracking-widest uppercase text-ink-dim mb-2">
        {label}
      </p>
      <ins
        className="adsbygoogle block"
        style={{ display: 'block' }}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
