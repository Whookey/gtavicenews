'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@/types';
import type { SearchResult } from '@/app/api/search/route';

interface SearchOverlayProps {
  locale: Locale;
}

const TYPE_ICON: Record<SearchResult['type'], string> = {
  news: '📰', guide: '📘', theory: '🔍', forum: '💬',
};

export default function SearchOverlay({ locale }: SearchOverlayProps) {
  const t = useTranslations('misc');
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setResults([]);
  }, []);

  // Keyboard shortcut: Ctrl/Cmd+K opens, Escape closes
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      } else if (e.key === 'Escape') {
        close();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  useEffect(() => {
    if (open) {
      document.body.style.overflow = 'hidden';
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (query.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}&locale=${locale}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        setResults(data.results ?? []);
      } catch {
        // aborted or network error — ignore
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => { if (debounceRef.current) clearTimeout(debounceRef.current); };
  }, [query, locale]);

  const grouped: Record<SearchResult['type'], SearchResult[]> = {
    news: [], guide: [], theory: [], forum: [],
  };
  for (const r of results) grouped[r.type].push(r);

  const groupLabels: Record<SearchResult['type'], string> = {
    news: t('searchNews'), guide: t('searchGuides'),
    theory: t('searchTheories'), forum: t('searchForum'),
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t('search')}
        className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-ink hover:border-neon-cyan/40 transition-all"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
          <circle cx="11" cy="11" r="7" />
          <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
        </svg>
        <span className="hidden lg:inline text-xs font-mono tracking-wider">{t('search')}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t('search')}
          className="fixed inset-0 z-[100] bg-bg-deep/90 backdrop-blur-md flex items-start justify-center pt-20 sm:pt-28 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) close(); }}
        >
          <div className="w-full max-w-xl glass-strong rounded-2xl border border-neon-cyan/20 shadow-[0_20px_60px_rgba(0,0,0,0.5)] overflow-hidden">
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-neon-cyan shrink-0" aria-hidden>
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                className="flex-1 bg-transparent outline-none text-ink placeholder:text-ink-dim text-sm"
              />
              <button onClick={close} aria-label="Close" className="text-ink-muted hover:text-neon-yellow transition-colors">
                <svg width="16" height="16" viewBox="0 0 14 14" fill="none" aria-hidden>
                  <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto">
              {query.trim().length < 2 && (
                <p className="text-center text-ink-dim text-xs py-8 font-mono">{t('searchHint')}</p>
              )}

              {query.trim().length >= 2 && loading && (
                <p className="text-center text-ink-muted text-sm py-8">{t('loading')}</p>
              )}

              {query.trim().length >= 2 && !loading && results.length === 0 && (
                <p className="text-center text-ink-muted text-sm py-8">{t('noResults')}</p>
              )}

              {!loading && results.length > 0 && (
                <div className="py-2">
                  {(Object.keys(grouped) as SearchResult['type'][]).map(type => (
                    grouped[type].length > 0 && (
                      <div key={type} className="mb-1">
                        <div className="px-4 py-1.5 text-[0.62rem] font-mono uppercase tracking-[0.25em] text-neon-cyan">
                          {groupLabels[type]}
                        </div>
                        {grouped[type].map((r, i) => (
                          <a
                            key={`${type}-${i}`}
                            href={r.url}
                            onClick={close}
                            className="flex items-start gap-3 px-4 py-2.5 hover:bg-white/5 transition-colors"
                          >
                            <span className="text-lg shrink-0 mt-0.5" aria-hidden>{TYPE_ICON[type]}</span>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm text-ink font-medium line-clamp-1">{r.title}</div>
                              {r.summary && (
                                <div className="text-xs text-ink-muted line-clamp-1 mt-0.5">{r.summary}</div>
                              )}
                            </div>
                          </a>
                        ))}
                      </div>
                    )
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
