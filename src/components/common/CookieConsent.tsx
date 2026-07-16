'use client';

import { useState, useEffect } from 'react';
import type { Locale } from '@/types';

const STORAGE_KEY = 'gvn-cookie-consent';

function L(loc: string, tr: string, es: string, de: string, en: string) {
  return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
}

export default function CookieConsent({ locale }: { locale: Locale }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) setVisible(true);
    } catch {
      setVisible(true);
    }
  }, []);

  function choose(value: 'accepted' | 'declined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // localStorage unavailable — banner will just reappear next visit
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="dialog"
      aria-label={L(locale, 'Çerez Onayı', 'Consentimiento de Cookies', 'Cookie-Zustimmung', 'Cookie Consent')}
      className="fixed bottom-0 inset-x-0 z-50 border-t border-white/10 bg-bg-deep/95 backdrop-blur-md"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <p className="text-ink-muted text-xs sm:text-sm leading-relaxed flex-1">
          {L(
            locale,
            'Bu site, deneyimi iyileştirmek ve kişiselleştirilmiş reklamlar sunmak için (Google AdSense dahil) çerezler kullanır. Devam ederek çerez kullanımını kabul etmiş olursunuz.',
            'Este sitio utiliza cookies para mejorar la experiencia y mostrar anuncios personalizados (incluido Google AdSense). Al continuar, aceptas el uso de cookies.',
            'Diese Website verwendet Cookies, um die Nutzung zu verbessern und personalisierte Werbung anzuzeigen (einschließlich Google AdSense). Durch die weitere Nutzung stimmen Sie der Cookie-Nutzung zu.',
            'This site uses cookies to improve your experience and to show personalized ads (including Google AdSense). By continuing, you agree to our use of cookies.',
          )}{' '}
          <a href={`/${locale}/privacy`} className="text-neon-cyan hover:underline">
            {L(locale, 'Gizlilik Politikası', 'Política de Privacidad', 'Datenschutzerklärung', 'Privacy Policy')}
          </a>
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => choose('declined')}
            className="px-4 py-2 rounded-lg text-xs font-mono tracking-wide text-ink-muted border border-white/10 hover:border-white/25 transition-colors"
          >
            {L(locale, 'Reddet', 'Rechazar', 'Ablehnen', 'Decline')}
          </button>
          <button
            type="button"
            onClick={() => choose('accepted')}
            className="px-4 py-2 rounded-lg text-xs font-mono tracking-wide text-bg-deep bg-neon-yellow hover:brightness-110 transition-all"
          >
            {L(locale, 'Kabul Et', 'Aceptar', 'Akzeptieren', 'Accept')}
          </button>
        </div>
      </div>
    </div>
  );
}
