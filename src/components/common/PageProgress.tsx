'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

export default function PageProgress() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [state, setState] = useState<'idle' | 'loading' | 'done'>('idle');
  const widthRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const prevKey = useRef(pathname + searchParams.toString());

  // Navigation complete → finish bar
  useEffect(() => {
    const key = pathname + searchParams.toString();
    if (key === prevKey.current) return;
    prevKey.current = key;
    setState('done');
    const t = setTimeout(() => setState('idle'), 500);
    return () => clearTimeout(t);
  }, [pathname, searchParams]);

  // Intercept link clicks → start bar
  useEffect(() => {
    function onMousedown(e: MouseEvent) {
      const a = (e.target as Element).closest('a');
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (!href || href.startsWith('#') || href.startsWith('http') || a.target === '_blank') return;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      widthRef.current = 0;
      setState('loading');

      let w = 0;
      const tick = () => {
        w = w < 20 ? w + 4 : w < 50 ? w + 2 : w < 75 ? w + 0.6 : w < 82 ? w + 0.1 : w;
        widthRef.current = w;
        if (w < 82) rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    }

    document.addEventListener('mousedown', onMousedown, { passive: true });
    return () => document.removeEventListener('mousedown', onMousedown);
  }, []);

  // Keep width ref in sync with CSS var for smooth animation
  useEffect(() => {
    if (state === 'idle') { widthRef.current = 0; return; }
    if (state === 'done') { widthRef.current = 100; return; }
  }, [state]);

  if (state === 'idle') return null;

  return (
    <div
      aria-hidden
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        zIndex: 9999,
        height: '2px',
        pointerEvents: 'none',
        width: state === 'done' ? '100%' : `${widthRef.current}%`,
        background: 'linear-gradient(90deg, #5df2ff 0%, #ffd37a 50%, #ff7d66 100%)',
        boxShadow: '0 0 6px rgba(93,242,255,0.5)',
        transition: state === 'done'
          ? 'width 0.2s ease-out, opacity 0.4s 0.3s ease'
          : 'width 0.08s linear',
        opacity: state === 'done' ? 0 : 1,
        willChange: 'width, opacity',
      }}
    />
  );
}
