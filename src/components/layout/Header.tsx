'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { createClient } from '@/lib/supabase/client';
import { forumPath, theoriesPath, leaderboardPath, newsPath, guidesPath } from '@/lib/paths';
import type { Locale, UserProfile } from '@/types';

interface HeaderProps {
  locale: Locale;
  user?: UserProfile | null;
}

const LOCALES: Locale[] = ['en', 'tr', 'es', 'de'];
const FLAGS: Record<Locale, string> = { en: '🇺🇸', tr: '🇹🇷', es: '🇪🇸', de: '🇩🇪' };
const LANG_NAMES: Record<Locale, string> = { en: 'English', tr: 'Türkçe', es: 'Español', de: 'Deutsch' };

export default function Header({ locale, user: initialUser }: HeaderProps) {
  const t = useTranslations();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(initialUser ?? null);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const forumBase = forumPath(locale);
  const theoriesBase = theoriesPath(locale);
  const leaderboardBase = leaderboardPath(locale);
  const newsBase = newsPath(locale);
  const guidesBase = guidesPath(locale);

  const navItems = [
    { href: `/${locale}/${newsBase}`, label: t('nav.news'), key: 'news' },
    { href: `/${locale}/${forumBase}`, label: t('nav.forum'), key: 'forum' },
    { href: `/${locale}/${theoriesBase}`, label: t('nav.theories'), key: 'theories' },
    { href: `/${locale}/${guidesBase}`, label: t('nav.guides'), key: 'guides' },
    { href: `/${locale}/${leaderboardBase}`, label: t('nav.leaderboard'), key: 'leaderboard' },
  ];

  const onScroll = useCallback(() => setScrolled(window.scrollY > 24), []);

  useEffect(() => {
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [onScroll]);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  useEffect(() => { setMenuOpen(false); }, [pathname]);

  // Click outside to close user menu
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
        setLangOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  // Hydrate auth state on client
  useEffect(() => {
    const sb = createClient();
    sb.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        sb.from('profiles').select('*').eq('id', session.user.id).single().then(({ data }) => {
          if (data) setUser(data as UserProfile);
        });
      } else {
        setUser(null);
      }
    });
  }, []);

  async function handleSignOut() {
    const sb = createClient();
    await sb.auth.signOut();
    setUser(null);
    setUserMenuOpen(false);
    window.location.href = `/${locale}`;
  }

  function isActive(href: string) {
    return pathname.startsWith(href);
  }

  const homeHref = `/${locale}`;

  const ticker = `NEW COMMUNITY PLATFORM LIVE • GTA VI — 19.11.2026 • VICE CITY RETURNS • JOIN NOW • LUCIA & JASON • ROCKSTAR GAMES • COMMUNITY FORUM OPEN • SUBMIT YOUR THEORIES • ★`;

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-50 transition-all duration-300',
        scrolled && 'is-scrolled',
      )}
    >
      {/* Breaking news ticker */}
      <div className="relative overflow-hidden bg-neon-gradient text-bg shadow-[0_10px_30px_rgba(93,242,255,0.14)]">
        <div className="absolute left-0 top-0 bottom-0 w-20 z-10 pointer-events-none" style={{ background: 'linear-gradient(90deg,rgba(8,19,26,0.55),transparent)' }} />
        <div className="absolute right-0 top-0 bottom-0 w-20 z-10 pointer-events-none" style={{ background: 'linear-gradient(270deg,rgba(8,19,26,0.55),transparent)' }} />
        <div className="relative h-7 flex items-center">
          <div className="flex shrink-0 whitespace-nowrap animate-ticker font-display tracking-widest text-xs">
            {[0, 1].map(i => (
              <span key={i} className="inline-flex items-center px-6">
                <span className="live-dot mr-3" aria-hidden />
                <span>{ticker}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Main nav shell */}
      <div className={cn(
        'transition-all duration-300',
        scrolled
          ? 'bg-bg-deep/94 backdrop-blur-[18px] border-b border-neon-cyan/16 shadow-[0_12px_28px_rgba(0,0,0,0.28)]'
          : 'bg-gradient-to-b from-bg/72 to-bg/42 border-b border-white/5',
      )}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className={cn(
            'flex items-center justify-between transition-all duration-300',
            scrolled ? 'py-2' : 'py-3.5',
          )}>
            {/* Logo */}
            <a href={homeHref} className="group flex items-center gap-3 shrink-0" aria-label="GTAViceNews Home">
              <span className="relative inline-flex items-center justify-center w-9 h-9 rounded-xl bg-vice-gradient border border-neon-cyan/30 shadow-neon-pink overflow-hidden">
                <span className="absolute inset-0 opacity-35" style={{ backgroundImage: 'linear-gradient(rgba(93,242,255,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(255,125,102,0.06) 1px, transparent 1px)', backgroundSize: '8px 8px' }} />
                <span className="font-display text-neon-yellow text-base leading-none relative z-10">V</span>
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-lg tracking-[0.18em] text-ink group-hover:neon-text-yellow transition-all">GTAVICE</span>
                <span className="font-mono text-[0.55rem] text-neon-cyan tracking-[0.32em]">NEWS</span>
              </span>
            </a>

            {/* Desktop nav */}
            <nav className="hidden xl:flex items-center gap-5" aria-label="Main navigation">
              {navItems.map(item => (
                <a
                  key={item.key}
                  href={item.href}
                  aria-current={isActive(item.href) ? 'page' : undefined}
                  className={cn('nav-link', isActive(item.href) && 'active')}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            {/* Right side: lang + auth */}
            <div className="flex items-center gap-2" ref={userMenuRef}>
              {/* Language dropdown */}
              <div className="relative hidden lg:block">
                <button
                  onClick={() => setLangOpen(v => !v)}
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-mono tracking-wider text-ink hover:border-neon-cyan/40 transition-all"
                >
                  {FLAGS[locale]} {locale.toUpperCase()}
                  <svg className={cn('w-3 h-3 transition-transform', langOpen && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                    <path d="M6 9l6 6 6-6"/>
                  </svg>
                </button>
                {langOpen && (
                  <div className="absolute right-0 top-full mt-2 glass-strong rounded-xl border border-white/12 overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.4)] z-50 w-44">
                    {LOCALES.map(l => (
                      <a
                        key={l}
                        href={`/${l}`}
                        className={cn(
                          'flex items-center gap-2.5 px-4 py-2.5 text-sm transition-colors',
                          l === locale ? 'text-neon-cyan bg-neon-cyan/8' : 'text-ink hover:text-neon-yellow hover:bg-white/4',
                        )}
                      >
                        <span>{FLAGS[l]}</span>
                        <span>{LANG_NAMES[l]}</span>
                        {l === locale && <span className="ml-auto text-xs">✓</span>}
                      </a>
                    ))}
                  </div>
                )}
              </div>

              {/* Auth state */}
              {user ? (
                <div className="relative">
                  <button
                    onClick={() => setUserMenuOpen(v => !v)}
                    className="flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-2 py-1.5 hover:border-neon-cyan/40 transition-all"
                    aria-expanded={userMenuOpen}
                  >
                    {user.avatar_url ? (
                      <img src={user.avatar_url} alt={user.username} className="w-6 h-6 rounded-full object-cover" />
                    ) : (
                      <span className="w-6 h-6 rounded-full bg-neon-gradient flex items-center justify-center text-[0.6rem] font-bold text-bg">
                        {(user.display_name ?? user.username)[0].toUpperCase()}
                      </span>
                    )}
                    <span className="hidden sm:block text-xs font-medium text-ink max-w-[80px] truncate">
                      {user.display_name ?? user.username}
                    </span>
                    <span className="hidden sm:block text-[0.55rem] font-mono text-neon-cyan bg-neon-cyan/10 px-1.5 py-0.5 rounded">
                      Lv.{user.level}
                    </span>
                    <svg className={cn('w-3 h-3 text-ink-muted transition-transform', userMenuOpen && 'rotate-180')} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden>
                      <path d="M6 9l6 6 6-6"/>
                    </svg>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 glass-strong rounded-xl border border-white/12 overflow-hidden shadow-[0_16px_40px_rgba(0,0,0,0.4)] z-50 w-52">
                      <div className="px-4 py-3 border-b border-white/8">
                        <div className="text-sm font-medium text-ink">{user.display_name ?? user.username}</div>
                        <div className="text-xs text-neon-cyan">@{user.username}</div>
                        <div className="text-xs text-ink-muted mt-0.5">{user.xp.toLocaleString()} XP</div>
                      </div>
                      {[
                        { href: `/${locale}/profile/${user.username}`, label: '👤 My Profile' },
                        { href: `/${locale}/profile/${user.username}/edit`, label: '⚙️ Settings' },
                        { href: `/${locale}/${forumBase}/create`, label: '✍️ New Thread' },
                        { href: `/${locale}/${theoriesBase}/create`, label: '🔍 Submit Theory' },
                        { href: `/${locale}/${leaderboardBase}`, label: '🏆 Leaderboard' },
                      ].map(link => (
                        <a key={link.href} href={link.href} className="block px-4 py-2.5 text-sm text-ink hover:text-neon-yellow hover:bg-white/4 transition-colors">
                          {link.label}
                        </a>
                      ))}
                      <div className="border-t border-white/8">
                        <button onClick={handleSignOut} className="w-full text-left px-4 py-2.5 text-sm text-ink-muted hover:text-red-400 hover:bg-red-500/5 transition-colors">
                          🚪 Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="hidden sm:flex items-center gap-2">
                  <a href={`/${locale}/auth/login`} className="text-sm font-mono tracking-wider text-ink hover:text-neon-yellow transition-colors px-3 py-1.5">
                    {t('nav.signIn')}
                  </a>
                  <a href={`/${locale}/auth/register`} className="btn-neon text-sm px-4 py-2">
                    {t('nav.signUp')}
                  </a>
                </div>
              )}

              {/* Hamburger */}
              <button
                type="button"
                onClick={() => setMenuOpen(v => !v)}
                aria-label="Menu"
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                className="xl:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border border-white/10 text-ink hover:text-neon-yellow hover:border-neon-cyan/60 transition-colors"
              >
                {menuOpen ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
                    <path d="M1 1l12 12M13 1L1 13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  </svg>
                ) : (
                  <svg width="18" height="14" viewBox="0 0 18 14" fill="none" aria-hidden>
                    <path d="M1 1h16M1 7h16M1 13h16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/>
                  </svg>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div
        id="mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
        className={cn(
          'xl:hidden fixed inset-0 top-0 bg-bg-deep/96 backdrop-blur-xl z-40 transition-all duration-300 overflow-y-auto',
          menuOpen ? 'opacity-100 visible' : 'opacity-0 invisible pointer-events-none',
        )}
      >
        <div className="min-h-full flex flex-col pt-28 px-6 pb-10">
          {/* Language */}
          <div className="mb-6">
            <div className="font-mono text-[0.65rem] uppercase tracking-[0.3em] text-ink-muted mb-3">{t('nav.language')}</div>
            <div className="flex flex-wrap gap-2">
              {LOCALES.map(l => (
                <a
                  key={l}
                  href={`/${l}`}
                  className={cn(
                    'px-3 py-1.5 rounded-full font-mono tracking-widest text-xs border transition-all',
                    l === locale
                      ? 'border-neon-cyan/70 text-neon-cyan shadow-neon-yellow bg-neon-cyan/8'
                      : 'border-white/10 text-ink hover:border-neon-yellow/60 hover:text-neon-yellow',
                  )}
                >
                  {FLAGS[l]} {LANG_NAMES[l]}
                </a>
              ))}
            </div>
          </div>

          {/* Nav */}
          <nav className="flex flex-col gap-1 mb-6" aria-label="Mobile navigation">
            {[
              { href: homeHref, label: t('nav.home'), key: 'home' },
              ...navItems,
            ].map((item, idx) => (
              <a
                key={item.key}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                onClick={() => setMenuOpen(false)}
                className={cn(
                  'font-display text-3xl sm:text-4xl tracking-widest uppercase border-b border-white/8 py-3 transition-colors',
                  isActive(item.href) ? 'text-neon-yellow' : 'text-ink hover:text-neon-yellow',
                )}
                style={menuOpen ? { animation: `mobileItemIn 0.45s cubic-bezier(0.22,1,0.36,1) backwards`, animationDelay: `${idx * 0.05}s` } : {}}
              >
                {item.label}
              </a>
            ))}
          </nav>

          {/* Auth */}
          {user ? (
            <div className="mt-auto space-y-3">
              <a href={`/${locale}/profile/${user.username}`} className="flex items-center gap-3 glass rounded-xl border border-white/8 p-4">
                {user.avatar_url ? (
                  <img src={user.avatar_url} alt={user.username} className="w-10 h-10 rounded-full object-cover" />
                ) : (
                  <span className="w-10 h-10 rounded-full bg-neon-gradient flex items-center justify-center text-sm font-bold text-bg">
                    {(user.display_name ?? user.username)[0].toUpperCase()}
                  </span>
                )}
                <div>
                  <div className="text-sm font-medium text-ink">{user.display_name ?? user.username}</div>
                  <div className="text-xs text-neon-cyan">Lv.{user.level} · {user.xp.toLocaleString()} XP</div>
                </div>
              </a>
              <button onClick={handleSignOut} className="btn-ghost w-full text-sm py-2">Sign Out</button>
            </div>
          ) : (
            <div className="mt-auto flex flex-col gap-2">
              <a href={`/${locale}/auth/register`} className="btn-neon text-center">Create Account</a>
              <a href={`/${locale}/auth/login`} className="btn-ghost text-center">Sign In</a>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes mobileItemIn {
          from { opacity: 0; transform: translateX(-24px); }
          to { opacity: 1; transform: translateX(0); }
        }
      `}</style>
    </header>
  );
}
