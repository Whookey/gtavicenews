'use client';

import { useState, useTransition } from 'react';
import { createClient } from '@/lib/supabase/client';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { tr } from 'date-fns/locale';

interface Props {
  threads: Record<string, unknown>[];
  replies: Record<string, unknown>[];
  reports: Record<string, unknown>[];
  users: Record<string, unknown>[];
}

export default function AdminForumPanel({ threads, replies, reports, users }: Props) {
  const [tab, setTab] = useState<'threads' | 'replies' | 'reports' | 'users'>('threads');
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState('');

  const sb = createClient();

  async function moderateThread(id: string, action: 'remove' | 'pin' | 'unpin' | 'feature' | 'shadow_ban' | 'suspicious' | 'delete') {
    startTransition(async () => {
      if (action === 'delete') {
        await sb.from('forum_threads').delete().eq('id', id);
      } else {
        const update: Record<string, unknown> = {};
        if (action === 'remove') update.status = 'removed';
        else if (action === 'pin') update.is_pinned = true;
        else if (action === 'unpin') update.is_pinned = false;
        else if (action === 'feature') update.is_featured = true;
        else if (action === 'shadow_ban') update.is_shadow_banned = true;
        else if (action === 'suspicious') { update.is_shadow_banned = true; update.status = 'removed'; }
        await sb.from('forum_threads').update(update).eq('id', id);
      }
      window.location.reload();
    });
  }

  async function moderateReply(id: string, action: 'remove' | 'delete') {
    startTransition(async () => {
      if (action === 'delete') {
        await sb.from('forum_replies').delete().eq('id', id);
      } else {
        await sb.from('forum_replies').update({ is_shadow_banned: true }).eq('id', id);
      }
      window.location.reload();
    });
  }

  async function moderateUser(id: string, action: 'ban' | 'unban' | 'make_mod' | 'revoke_mod') {
    startTransition(async () => {
      const update: Record<string, unknown> = {};
      if (action === 'ban') update.is_banned = true;
      else if (action === 'unban') update.is_banned = false;
      else if (action === 'make_mod') update.is_moderator = true;
      else if (action === 'revoke_mod') update.is_moderator = false;
      await sb.from('profiles').update(update).eq('id', id);
      window.location.reload();
    });
  }

  async function resolveReport(id: string, status: 'resolved' | 'dismissed') {
    startTransition(async () => {
      await sb.from('reports').update({ status, resolved_at: new Date().toISOString() }).eq('id', id);
      window.location.reload();
    });
  }

  const filteredThreads = threads.filter(t =>
    !search || (t.title as string)?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredUsers = users.filter(u =>
    !search || (u.username as string)?.toLowerCase().includes(search.toLowerCase())
  );

  const fmtDate = (d: string) => formatDistanceToNow(new Date(d), { addSuffix: true, locale: tr });

  const TABS = [
    { id: 'threads', label: `Başlıklar (${threads.length})` },
    { id: 'replies', label: `Yanıtlar (${replies.length})` },
    { id: 'reports', label: `Raporlar (${reports.length})`, alert: reports.length > 0 },
    { id: 'users', label: `Kullanıcılar (${users.length})` },
  ];

  return (
    <div className="min-h-screen bg-bg-deep">
      <div className="max-w-6xl mx-auto px-6 py-8">
        <h1 className="font-display text-3xl text-neon-yellow tracking-widest mb-6">FORUM YÖNETİMİ</h1>

        {/* Tabs */}
        <div className="flex gap-1 mb-6 border-b border-white/8 pb-0">
          {TABS.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as typeof tab)}
              className={cn(
                'px-4 py-2.5 text-sm font-mono tracking-wider border-b-2 transition-all relative',
                tab === t.id ? 'border-neon-cyan text-neon-cyan' : 'border-transparent text-ink-muted hover:text-ink'
              )}
            >
              {t.label}
              {t.alert && <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />}
            </button>
          ))}
        </div>

        {/* Search */}
        <input
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Ara..."
          className="mb-4 w-full bg-bg-card border border-white/10 rounded-xl px-4 py-2.5 text-ink placeholder:text-ink-muted/50 focus:outline-none focus:border-neon-cyan/60"
        />

        {/* ── THREADS ─────────────────────────────────────────────────── */}
        {tab === 'threads' && (
          <div className="space-y-2">
            {filteredThreads.length === 0 && (
              <p className="text-ink-muted text-sm text-center py-8">Başlık bulunamadı</p>
            )}
            {filteredThreads.map(thread => (
              <div key={thread.id as string} className={cn(
                'glass rounded-xl border p-4',
                thread.is_shadow_banned ? 'border-red-500/30' : 'border-white/8'
              )}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink text-sm truncate">{thread.title as string}</p>
                    <p className="text-xs text-ink-muted mt-0.5 flex flex-wrap gap-x-2">
                      <span>by <span className="text-neon-cyan">{(thread.author as Record<string, string> | null)?.username ?? '?'}</span></span>
                      <span>·</span>
                      <span>{fmtDate(thread.created_at as string)}</span>
                      <span>·</span>
                      <span className={thread.status === 'published' ? 'text-emerald-400' : 'text-red-400'}>{thread.status as string}</span>
                      {Boolean(thread.is_pinned) && <span className="text-neon-yellow">· 📌 Sabitlenmiş</span>}
                      {Boolean(thread.is_shadow_banned) && <span className="text-orange-400">· 👻 Gizli Ban</span>}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0 flex-wrap justify-end">
                    <button
                      onClick={() => moderateThread(thread.id as string, thread.is_pinned ? 'unpin' : 'pin')}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-white/10 text-ink-muted hover:text-neon-yellow hover:border-neon-yellow/40 transition-all"
                    >
                      {thread.is_pinned ? 'Sabiti Kaldır' : 'Sabitle'}
                    </button>
                    <button
                      onClick={() => moderateThread(thread.id as string, 'feature')}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-white/10 text-ink-muted hover:text-neon-cyan hover:border-neon-cyan/40 transition-all"
                    >
                      Öne Çıkar
                    </button>
                    <button
                      onClick={() => { if (window.confirm('Bu başlık şüpheli olarak işaretlensin mi ve gizlensin mi?')) moderateThread(thread.id as string, 'suspicious'); }}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-orange-500/30 text-orange-400 hover:bg-orange-500/10 transition-all"
                    >
                      ⚠️ Şüpheli
                    </button>
                    <button
                      onClick={() => { if (window.confirm('Bu başlığı tamamen silmek istediğinden emin misin? Bu işlem geri alınamaz.')) moderateThread(thread.id as string, 'delete'); }}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      🗑️ Sil
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── REPLIES ─────────────────────────────────────────────────── */}
        {tab === 'replies' && (
          <div className="space-y-2">
            {replies.length === 0 && (
              <p className="text-ink-muted text-sm text-center py-8">Yanıt bulunamadı</p>
            )}
            {replies.map(reply => (
              <div key={reply.id as string} className="glass rounded-xl border border-white/8 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-ink line-clamp-2" dangerouslySetInnerHTML={{ __html: reply.body_html as string }} />
                    <p className="text-xs text-ink-muted mt-1">
                      by <span className="text-neon-cyan">{(reply.author as Record<string, string> | null)?.username ?? '?'}</span>
                      {' · '}{fmtDate(reply.created_at as string)}
                    </p>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    <button
                      onClick={() => { if (window.confirm('Bu yanıtı gizle?')) moderateReply(reply.id as string, 'remove'); }}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-orange-500/30 text-orange-400 hover:bg-orange-500/10 transition-all"
                    >
                      Gizle
                    </button>
                    <button
                      onClick={() => { if (window.confirm('Bu yanıtı kalıcı olarak sil?')) moderateReply(reply.id as string, 'delete'); }}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-red-500/30 text-red-400 hover:bg-red-500/10 transition-all"
                    >
                      🗑️ Sil
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── REPORTS ─────────────────────────────────────────────────── */}
        {tab === 'reports' && (
          <div className="space-y-3">
            {reports.length === 0 ? (
              <div className="glass rounded-xl p-8 border border-white/8 text-center text-ink-muted">
                Bekleyen rapor yok ✓
              </div>
            ) : reports.map(report => (
              <div key={report.id as string} className="glass rounded-xl border border-red-500/20 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      {String(report.content_type)} raporu: <span className="text-neon-yellow">{String(report.reason)}</span>
                    </p>
                    <p className="text-xs text-ink-muted mt-1">{String(report.details ?? '')}</p>
                    <p className="text-xs text-ink-muted mt-0.5">{fmtDate(String(report.created_at))}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={() => resolveReport(report.id as string, 'resolved')}
                      disabled={isPending}
                      className="text-xs px-3 py-1 rounded border border-emerald-500/40 text-emerald-400 hover:bg-emerald-500/10 transition-all"
                    >
                      Çözüldü
                    </button>
                    <button
                      onClick={() => resolveReport(report.id as string, 'dismissed')}
                      disabled={isPending}
                      className="text-xs px-3 py-1 rounded border border-white/10 text-ink-muted hover:text-ink transition-all"
                    >
                      Reddet
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ── USERS ───────────────────────────────────────────────────── */}
        {tab === 'users' && (
          <div className="space-y-2">
            {filteredUsers.length === 0 && (
              <p className="text-ink-muted text-sm text-center py-8">Kullanıcı bulunamadı</p>
            )}
            {filteredUsers.map(user => (
              <div key={user.id as string} className="glass rounded-xl border border-white/8 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {user.avatar_url ? (
                      <img src={user.avatar_url as string} alt={user.username as string} className="w-8 h-8 rounded-full object-cover shrink-0" />
                    ) : (
                      <span className="w-8 h-8 rounded-full bg-neon-gradient flex items-center justify-center text-xs font-bold text-bg shrink-0">
                        {(user.username as string)[0].toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{String(user.display_name ?? user.username)}</p>
                      <p className="text-xs text-ink-muted flex flex-wrap gap-x-1">
                        <span>@{String(user.username)}</span>
                        <span>·</span>
                        <span>Lv.{Number(user.level)}</span>
                        <span>·</span>
                        <span>{Number(user.xp).toLocaleString('tr-TR')} XP</span>
                        {Boolean(user.is_banned) && <span className="text-red-400">· BANLANDI</span>}
                        {Boolean(user.is_moderator) && <span className="text-neon-cyan">· MOD</span>}
                        {Boolean(user.is_admin) && <span className="text-neon-yellow">· ADMİN</span>}
                        <span>·</span>
                        <span>{fmtDate(String(user.joined_at))}</span>
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5 shrink-0 flex-wrap">
                    <button
                      onClick={() => moderateUser(user.id as string, user.is_moderator ? 'revoke_mod' : 'make_mod')}
                      disabled={isPending}
                      className="text-xs px-2.5 py-1 rounded border border-neon-cyan/30 text-neon-cyan hover:bg-neon-cyan/8 transition-all"
                    >
                      {user.is_moderator ? 'Mod Yetkisini Al' : 'Mod Yap'}
                    </button>
                    <button
                      onClick={() => moderateUser(user.id as string, user.is_banned ? 'unban' : 'ban')}
                      disabled={isPending}
                      className={cn(
                        'text-xs px-2.5 py-1 rounded border transition-all',
                        user.is_banned
                          ? 'border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/8'
                          : 'border-red-500/30 text-red-400 hover:bg-red-500/8'
                      )}
                    >
                      {user.is_banned ? 'Banı Kaldır' : 'Banla'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
