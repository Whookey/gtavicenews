'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function PageProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [width, setWidth] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rafRef = useRef<number | null>(null);
  const prevRef = useRef(pathname + searchParams.toString());

  useEffect(() => {
    const current = pathname + searchParams.toString();
    if (current === prevRef.current) return;
    prevRef.current = current;

    // Navigation completed — finish the bar
    setWidth(100);
    const t = setTimeout(() => {
      setLoading(false);
      setWidth(0);
    }, 400);
    return () => clearTimeout(t);
  }, [pathname, searchParams]);

  // Intercept link clicks to start the bar
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const target = (e.target as Element).closest('a');
      if (!target) return;
      const href = target.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('http')) return;
      if (target.target === '_blank') return;

      // Start loading bar
      if (timerRef.current) clearTimeout(timerRef.current);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setLoading(true);
      setWidth(0);

      // Animate to ~75% quickly, then slow down
      let w = 0;
      const animate = () => {
        w = w < 50 ? w + 3 : w < 70 ? w + 1 : w < 80 ? w + 0.3 : w;
        if (w < 80) {
          setWidth(w);
          rafRef.current = requestAnimationFrame(animate);
        }
      };
      requestAnimationFrame(animate);
    }

    document.addEventListener('click', handleClick, { capture: true });
    return () => document.removeEventListener('click', handleClick, { capture: true });
  }, []);

  if (!loading && width === 0) return null;

  return (
    <>
      {/* Top progress bar */}
      <div
        className="fixed top-0 left-0 z-[9999] h-[3px] pointer-events-none"
        style={{
          width: `${width}%`,
          background: 'linear-gradient(90deg, #5df2ff 0%, #ffd37a 50%, #ff7d66 100%)',
          boxShadow: '0 0 8px rgba(93,242,255,0.6), 0 0 16px rgba(255,211,122,0.3)',
          transition: width === 100 ? 'width 0.3s ease-out, opacity 0.4s ease' : 'width 0.1s linear',
          opacity: width === 100 ? 0 : 1,
        }}
      />

      {/* Subtle page overlay for instant visual feedback */}
      {loading && width < 90 && (
        <div
          className="fixed inset-0 z-[9998] pointer-events-none"
          style={{
            background: 'rgba(4, 9, 14, 0.15)',
            backdropFilter: 'blur(0.5px)',
            opacity: Math.min(0.6, (width / 80) * 0.6),
            transition: 'opacity 0.2s ease',
          }}
        />
      )}
    </>
  );
}
