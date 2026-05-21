'use client';

import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';

const NAV = [
  { href: '/admin',              label: 'Dashboard',       icon: '◈' },
  { href: '/admin/pending',      label: 'İnceleme Kuyruğu', icon: '◎', badge: true },
  { href: '/admin/articles',     label: 'Haberler',        icon: '◆' },
  { href: '/admin/articles/new', label: 'Yeni Haber',      icon: '+' },
  { href: '/admin/guides',       label: 'Rehberler',       icon: '📖' },
  { href: '/admin/guides/new',   label: 'Yeni Rehber',     icon: '+' },
  { href: '/admin/forum',        label: 'Forum Yönetimi',  icon: '💬' },
  { href: '/admin/pipeline',     label: 'Pipeline',        icon: '⟳' },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pendingCount, setPendingCount] = useState(0);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    fetch('/api/admin/articles?status=pending&limit=1')
      .then(r => r.json())
      .then(d => setPendingCount(d.total ?? 0))
      .catch(() => {});
  }, [pathname]);

  async function handleLogout() {
    const sb = createClient();
    await sb.auth.signOut();
    router.push('/admin/login');
  }

  const Sidebar = () => (
    <aside className="flex flex-col h-full bg-bg-deep border-r border-white/8 w-60 shrink-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-white/8">
        <a href="/admin" className="flex items-center gap-2">
          <span className="w-8 h-8 rounded-lg bg-vice-gradient flex items-center justify-center font-display text-neon-yellow text-sm">V</span>
          <span>
            <span className="block font-display text-sm tracking-widest text-ink">GTAVICE</span>
            <span className="block font-mono text-[0.55rem] text-neon-cyan tracking-widest">ADMIN</span>
          </span>
        </a>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV.map(item => {
          const active = item.href === '/admin'
            ? pathname === '/admin'
            : pathname.startsWith(item.href);
          return (
            <a
              key={item.href}
              href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl font-mono text-xs tracking-widest uppercase transition-all',
                active
                  ? 'bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/20'
                  : 'text-ink-muted hover:text-ink hover:bg-white/5'
              )}
            >
              <span className="text-base w-4 text-center">{item.icon}</span>
              <span className="flex-1">{item.label}</span>
              {item.badge && pendingCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-orange-500/20 text-orange-400 text-[0.6rem] font-bold">
                  {pendingCount}
                </span>
              )}
            </a>
          );
        })}
      </nav>

      {/* Bottom: site link + logout */}
      <div className="px-3 py-4 border-t border-white/8 space-y-1">
        <a
          href="/tr"
          target="_blank"
          className="flex items-center gap-3 px-3 py-2 rounded-xl font-mono text-xs tracking-widest uppercase text-ink-dim hover:text-neon-yellow transition-colors"
        >
          <span>↗</span><span>Siteyi Görüntüle</span>
        </a>
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-xl font-mono text-xs tracking-widest uppercase text-ink-dim hover:text-red-400 transition-colors"
        >
          <span>⏏</span><span>Çıkış Yap</span>
        </button>
      </div>
    </aside>
  );

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Desktop sidebar */}
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="flex">
            <Sidebar />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {/* Mobile top bar */}
        <div className="lg:hidden flex items-center gap-3 px-4 py-3 border-b border-white/8 bg-bg-deep">
          <button
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-lg border border-white/10 text-ink hover:text-neon-yellow"
          >
            <svg width="16" height="12" viewBox="0 0 16 12" fill="none">
              <path d="M1 1h14M1 6h14M1 11h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
          <span className="font-display text-sm tracking-widest text-ink">ADMIN</span>
        </div>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
