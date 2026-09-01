'use client';

import { useEffect, useRef } from 'react';

/**
 * One ad unit.
 *
 * Placement-addressed, not provider-addressed: callers write
 * `<AdSlot placement="article-mid" />` and never name AdSense. Swapping to Ad
 * Manager or adding a second network is then a change to this file alone
 * (#32).
 *
 * Two properties matter more than anything else here:
 *
 *   * The box reserves its height before the ad arrives. An unreserved slot
 *     inserts itself into the layout mid-read and shoves the paragraph the
 *     reader was on down the screen — the single worst thing ads do to a news
 *     site, and a direct CLS penalty on top (#33).
 *   * A missing slot id renders nothing at all. An empty reserved box on every
 *     article looks broken and earns nothing in exchange.
 */

const CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? 'ca-pub-6022163568235763';

export type Placement =
  | 'article-top'
  | 'article-mid'
  | 'article-end'
  | 'feed-inline'
  | 'sidebar';

/**
 * Slot ids come from the AdSense dashboard, so they are configuration. They
 * are NEXT_PUBLIC_ and therefore baked in at build time — setting them in
 * Netlify is not enough on its own, a deploy has to follow.
 */
const SLOT_IDS: Record<Placement, string | undefined> = {
  'article-top': process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  'article-mid': process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE,
  'article-end': process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_ARTICLE,
  'feed-inline': process.env.NEXT_PUBLIC_ADSENSE_SLOT_RELATED,
  sidebar: process.env.NEXT_PUBLIC_ADSENSE_SLOT_RELATED,
};

/** Reserved heights, chosen to match what AdSense actually returns for each
 *  position so the reservation is close to the delivered size. */
const MIN_HEIGHT: Record<Placement, string> = {
  'article-top': '280px',
  'article-mid': '280px',
  'article-end': '280px',
  'feed-inline': '280px',
  sidebar: '600px',
};

export default function AdSlot({
  placement,
  label = 'Advertisement',
  className = '',
}: {
  placement: Placement;
  label?: string;
  className?: string;
}) {
  const slot = SLOT_IDS[placement];
  const pushed = useRef(false);

  useEffect(() => {
    if (!slot || pushed.current) return;
    pushed.current = true;
    try {
      ((window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle ||= []).push({});
    } catch {
      // A blocked or failed loader must never take the article down with it.
    }
  }, [slot]);

  if (!slot) return null;

  return (
    <aside className={`ad-slot ${className}`} aria-label={label}>
      {/* Labelling the unit is required by most ad policies and is honest to
          the reader besides. */}
      <span className="ad-slot__label">{label}</span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', minHeight: MIN_HEIGHT[placement] }}
        data-ad-client={CLIENT}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
