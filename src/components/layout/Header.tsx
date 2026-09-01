'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Search, Sun, Moon } from 'lucide-react';
import { LOCALES } from '@/config/locales';

/**
 * The masthead.
 *
 * Seven links, a search box and a theme toggle. V1's header carried the eight
 * forum categories, a leaderboard, theories, a profile menu and an auth state,
 * which is a community platform's navigation on a publication — it pushed the
 * actual journalism below the fold on every page and gave a first-time reader
 * nothing to orient on.
 *
 * The nav is derived from the games and sections that carry content, not from
 * everything that exists.
 */

interface NavItem { label: string; href: string }

export default function Header({
  locale,
  nav,
  labels,
}: {
  locale: string;
  nav: NavItem[];
  labels: { search: string; menu: string; close: string; theme: string; language: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Route changes must close the drawer; leaving it open over the new page is
  // the classic mobile-nav bug.
  useEffect(() => { setOpen(false); }, [pathname]);

  // A locked body behind an open drawer stops the page scrolling underneath.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 bg-bg/95 backdrop-blur-sm border-b border-border">
      <div className="container-page">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-4">
          <div className="flex items-center gap-6 min-w-0">
            <Link href={`/${locale}`} className="shrink-0 font-extrabold tracking-tight text-step-1 leading-none">
              GTA<span className="text-accent">Vice</span>News
            </Link>

            <nav aria-label="Sections" className="hidden lg:flex items-center gap-5">
              {nav.map(item => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={`text-step--1 font-semibold transition-colors hover:text-accent ${
                    isActive(item.href) ? 'text-accent' : 'text-ink-2'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-1">
            <Link
              href={`/${locale}/search`}
              aria-label={labels.search}
              className="p-2 rounded text-ink-2 hover:text-accent hover:bg-bg-subtle"
            >
              <Search size={18} strokeWidth={2} />
            </Link>

            <ThemeToggle label={labels.theme} />

            <LocaleSwitcher locale={locale} label={labels.language} />

            <button
              type="button"
              onClick={() => setOpen(v => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? labels.close : labels.menu}
              className="lg:hidden p-2 rounded text-ink-2 hover:text-accent hover:bg-bg-subtle"
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Sections" className="lg:hidden border-t border-border bg-bg">
          <div className="container-page py-2">
            {nav.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`block py-3 text-step-1 font-semibold border-b border-border last:border-0 ${
                  isActive(item.href) ? 'text-accent' : 'text-ink'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}

/**
 * Theme toggle.
 *
 * Writes `data-theme` on <html> and remembers the choice. The inline script in
 * the root layout applies the stored value before first paint; without that
 * pairing a dark-mode reader gets a white flash on every navigation.
 */
function ThemeToggle({ label }: { label: string }) {
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.dataset.theme === 'dark');
  }, []);

  function toggle() {
    const next = dark ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    setDark(!dark);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      className="p-2 rounded text-ink-2 hover:text-accent hover:bg-bg-subtle"
    >
      {dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

/**
 * Language switcher.
 *
 * Swaps the locale segment and keeps the rest of the path. That is only
 * correct because V2 uses uniform path segments; under V1's localised routes
 * this would have needed a per-locale lookup table.
 *
 * Note it preserves the current slug, which will not exist in the target
 * language — the article route falls back to the section index rather than
 * 404ing, handled server-side.
 */
function LocaleSwitcher({ locale, label }: { locale: string; label: string }) {
  const pathname = usePathname();

  function hrefFor(code: string): string {
    const parts = pathname.split('/');
    parts[1] = code;
    return parts.join('/') || `/${code}`;
  }

  return (
    <div className="relative group">
      <button
        type="button"
        aria-label={label}
        className="px-2 py-2 rounded text-step--1 font-semibold uppercase text-ink-2 hover:text-accent hover:bg-bg-subtle"
      >
        {locale}
      </button>
      <div className="absolute right-0 top-full hidden group-hover:block group-focus-within:block pt-1 z-50">
        <ul className="bg-surface border border-border rounded shadow-lg py-1 min-w-[9rem]">
          {LOCALES.map(l => (
            <li key={l.code}>
              <Link
                href={hrefFor(l.code)}
                hrefLang={l.hreflang}
                className={`block px-3 py-1.5 text-step--1 hover:bg-bg-subtle ${
                  l.code === locale ? 'text-accent font-semibold' : 'text-ink-2'
                }`}
              >
                {l.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
