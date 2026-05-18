'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';

const RELEASE = new Date('2026-11-19T00:00:00Z').getTime();

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

function getTimeLeft(): TimeLeft {
  const diff = Math.max(0, RELEASE - Date.now());
  return {
    days: Math.floor(diff / 86_400_000),
    hours: Math.floor((diff % 86_400_000) / 3_600_000),
    minutes: Math.floor((diff % 3_600_000) / 60_000),
    seconds: Math.floor((diff % 60_000) / 1_000),
  };
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

interface CountdownProps {
  compact?: boolean;
}

export default function Countdown({ compact = false }: CountdownProps) {
  const t = useTranslations('hero');
  const [time, setTime] = useState<TimeLeft | null>(null);

  useEffect(() => {
    // Only start after hydration to avoid mismatch
    setTime(getTimeLeft());
    const id = setInterval(() => setTime(getTimeLeft()), 1000);
    return () => clearInterval(id);
  }, []);

  const units = [
    { label: t('countdownDays'), value: time?.days ?? 0 },
    { label: t('countdownHours'), value: time?.hours ?? 0 },
    { label: t('countdownMinutes'), value: time?.minutes ?? 0 },
    { label: t('countdownSeconds'), value: time?.seconds ?? 0 },
  ];

  if (compact) {
    return (
      <div className="flex items-center gap-3 font-mono" aria-label={t('countdownTitle')}>
        {units.map(({ label, value }, i) => (
          <div key={label} className="flex items-center gap-3">
            <div className="text-center">
              <span className="block text-2xl font-display tracking-wider text-neon-yellow animate-flicker">
                {pad(value)}
              </span>
              <span className="block text-[0.55rem] uppercase tracking-[0.2em] text-ink-muted">{label}</span>
            </div>
            {i < 3 && <span className="text-neon-pink text-xl font-bold self-start mt-0.5">:</span>}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="w-full" aria-label={t('countdownTitle')}>
      <p className="font-mono text-[0.65rem] tracking-[0.3em] uppercase text-ink-muted mb-4 text-center">
        {t('countdownTitle')}
      </p>
      <div className="flex items-center justify-center gap-2 sm:gap-4">
        {units.map(({ label, value }, i) => (
          <div key={label} className="flex items-center gap-2 sm:gap-4">
            <div className="flex flex-col items-center">
              <div className="relative glass rounded-xl px-3 sm:px-5 py-3 sm:py-4 min-w-[3.5rem] sm:min-w-[4.5rem] text-center">
                <span className="absolute inset-0 rounded-xl neon-border-yellow opacity-40" />
                <span className="block font-display text-3xl sm:text-4xl tracking-wider text-neon-yellow animate-flicker">
                  {pad(value)}
                </span>
              </div>
              <span className="mt-1.5 font-mono text-[0.6rem] uppercase tracking-[0.2em] text-ink-muted">
                {label}
              </span>
            </div>
            {i < 3 && (
              <span className="text-neon-pink text-2xl font-bold self-start mt-3 animate-pulse-neon">
                :
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
