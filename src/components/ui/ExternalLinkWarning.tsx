'use client';

import { useEffect, useState } from 'react';
import type { Locale } from '@/types';

interface Props {
  locale: Locale;
}

export default function ExternalLinkWarning({ locale }: Props) {
  const [pendingUrl, setPendingUrl] = useState<string | null>(null);

  const label = (tr: string, es: string, de: string, en: string) =>
    locale === 'tr' ? tr : locale === 'es' ? es : locale === 'de' ? de : en;

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      const anchor = (e.target as Element).closest('a[data-external="true"]');
      if (!anchor) return;

      const href = (anchor as HTMLAnchorElement).href;
      if (!href) return;

      try {
        const url = new URL(href);
        if (url.hostname === window.location.hostname) return;
      } catch {
        return;
      }

      e.preventDefault();
      e.stopPropagation();
      setPendingUrl(href);
    }

    document.addEventListener('click', handleClick, { capture: true });
    return () => document.removeEventListener('click', handleClick, { capture: true });
  }, []);

  if (!pendingUrl) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm" onClick={() => setPendingUrl(null)}>
      <div
        className="glass rounded-2xl border border-neon-yellow/30 p-6 max-w-md w-full shadow-[0_20px_60px_rgba(0,0,0,0.6)]"
        onClick={e => e.stopPropagation()}
      >
        <div className="text-3xl mb-3 text-center">🔗</div>
        <h2 className="font-display text-xl text-neon-yellow tracking-wide text-center mb-2">
          {label('Siteden Çıkıyorsunuz', '¿Salir del sitio?', 'Seite verlassen?', 'Leaving the Site')}
        </h2>
        <p className="text-sm text-ink-muted text-center mb-1">
          {label(
            'Şu adrese yönlendiriliyorsunuz:',
            'Serás redirigido a:',
            'Du wirst weitergeleitet zu:',
            'You are being redirected to:'
          )}
        </p>
        <p className="font-mono text-xs text-neon-cyan text-center break-all mb-5 px-2">
          {pendingUrl}
        </p>
        <p className="text-xs text-ink-muted text-center mb-5">
          {label(
            'Bu bağlantı GTAViceNews\'in dışına çıkmaktadır. Harici siteler kendi gizlilik politikalarına tabidir.',
            'Este enlace te saca de GTAViceNews. Los sitios externos tienen sus propias políticas de privacidad.',
            'Dieser Link führt dich aus GTAViceNews heraus. Externe Seiten unterliegen ihren eigenen Datenschutzrichtlinien.',
            'This link takes you outside of GTAViceNews. External sites have their own privacy policies.'
          )}
        </p>
        <div className="flex gap-3">
          <button
            onClick={() => setPendingUrl(null)}
            className="btn-ghost flex-1 text-sm py-2.5"
          >
            {label('Geri Dön', 'Volver', 'Zurück', 'Go Back')}
          </button>
          <a
            href={pendingUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setPendingUrl(null)}
            className="btn-neon flex-1 text-sm py-2.5 text-center"
          >
            {label('Devam Et', 'Continuar', 'Weiter', 'Continue')}
          </a>
        </div>
      </div>
    </div>
  );
}
