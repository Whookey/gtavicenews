import { createClient } from '@supabase/supabase-js';
import { formatDistanceToNow } from 'date-fns';
import { forumPath, theoriesPath, leaderboardPath } from '@/lib/paths';
import type { Locale, ForumThread, Theory, UserProfile } from '@/types';
import { getRankName } from '@/types';

interface Props { locale: Locale }

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

interface CommunityStats {
  members: number;
  threads: number;
  theories: number;
}

export default async function CommunityHub({ locale }: Props) {
  const sb = getSB();

  const fp = forumPath(locale);
  const tp = theoriesPath(locale);
  const lp = leaderboardPath(locale);

  if (!sb) {
    return (
      <section className="py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center text-ink-muted">
          Community features loading…
        </div>
      </section>
    );
  }

  try {
    const [hotRes, topTheoriesRes, topUsersRes, membersRes, threadsRes, theoriesRes] = await Promise.all([
      sb.from('forum_threads')
        .select('id, title, reply_count, view_count, vote_score, created_at, last_reply_at, category_id, author:profiles(username,display_name,avatar_url,level), category:forum_categories(slug,icon,color,name_en,name_tr,name_es,name_de)')
        .eq('status', 'published').eq('is_shadow_banned', false)
        .order('vote_score', { ascending: false })
        .order('last_reply_at', { ascending: false })
        .limit(5),
      sb.from('theories')
        .select('id, title, summary, credibility_score, vote_likely, vote_possible, vote_fake, cover_url, created_at, author:profiles(username,display_name,avatar_url,level)')
        .eq('status', 'published')
        .order('credibility_score', { ascending: false })
        .limit(4),
      sb.from('profiles')
        .select('id, username, display_name, avatar_url, level, xp, theory_count')
        .order('xp', { ascending: false })
        .limit(5),
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('forum_threads').select('id', { count: 'exact', head: true }).eq('status', 'published'),
      sb.from('theories').select('id', { count: 'exact', head: true }).eq('status', 'published'),
    ]);

    const hotThreads = (hotRes.data ?? []) as unknown as ForumThread[];
    const topTheories = (topTheoriesRes.data ?? []) as unknown as Theory[];
    const topUsers = (topUsersRes.data ?? []) as unknown as UserProfile[];
    const stats: CommunityStats = {
      members: membersRes.count ?? 0,
      threads: threadsRes.count ?? 0,
      theories: theoriesRes.count ?? 0,
    };

    return (
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* Section title */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="live-dot" aria-hidden />
                <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase text-neon-cyan">Live Community</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-wider text-neon-yellow">VICE CITY HUB</h2>
            </div>
            <div className="flex items-center gap-4 sm:gap-6 shrink-0">
              {[
                { label: 'Members', value: stats.members, color: 'text-neon-yellow' },
                { label: 'Threads', value: stats.threads, color: 'text-neon-cyan' },
                { label: 'Theories', value: stats.theories, color: 'text-neon-pink' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className={`font-display text-xl sm:text-2xl font-bold ${s.color}`}>{s.value.toLocaleString()}</div>
                  <div className="text-[0.6rem] font-mono uppercase tracking-wider text-ink-muted">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

            {/* HOT THREADS */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-display text-lg tracking-widest text-neon-pink uppercase">🔥 Hot Discussions</h3>
                <a href={`/${locale}/${fp}`} className="text-xs text-neon-cyan hover:underline">View all →</a>
              </div>

              {hotThreads.length > 0 ? (
                <div className="space-y-2">
                  {hotThreads.map(thread => {
                    const cat = thread.category as unknown as Record<string, string> | null;
                    const catSlug = cat?.slug ?? 'general';
                    const catName = cat ? (cat[`name_${locale}`] ?? cat.name_en) : '';
                    const author = thread.author as unknown as UserProfile | null;
                    return (
                      <a
                        key={thread.id}
                        href={`/${locale}/${fp}/${catSlug}/${thread.id}`}
                        className="flex items-start gap-3 glass rounded-xl border border-white/6 p-3 sm:p-4 hover:border-neon-cyan/20 transition-all group"
                      >
                        {cat && (
                          <span
                            className="text-lg w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-lg shrink-0"
                            style={{ background: `${cat.color}18` }}
                            aria-hidden
                          >
                            {cat.icon}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-medium text-ink group-hover:text-neon-yellow transition-colors leading-snug line-clamp-2 mb-1">
                            {thread.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-2 text-[0.65rem] text-ink-muted">
                            {author && (
                              <span className="text-neon-cyan shrink-0">{author.display_name ?? author.username}</span>
                            )}
                            {catName && <><span>·</span><span className="shrink-0">{catName}</span></>}
                            <span>·</span>
                            <span className="shrink-0">💬 {thread.reply_count}</span>
                            <span className={`tabular-nums shrink-0 ${(thread.vote_score ?? 0) > 0 ? 'text-neon-yellow' : ''}`}>
                              · {(thread.vote_score ?? 0) > 0 ? '+' : ''}{thread.vote_score ?? 0}
                            </span>
                          </div>
                        </div>
                        <time className="text-[0.62rem] text-ink-muted shrink-0 hidden sm:block" dateTime={thread.created_at}>
                          {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
                        </time>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <div className="glass rounded-xl p-8 border border-white/6 text-center">
                  <p className="text-ink-muted text-sm mb-3">No discussions yet.</p>
                  <a href={`/${locale}/${fp}`} className="btn-neon text-sm py-2 px-5 inline-block">Start a Discussion</a>
                </div>
              )}

              <a href={`/${locale}/${fp}`} className="btn-ghost w-full text-sm py-2.5 text-center block">
                Browse All Forum →
              </a>
            </div>

            {/* SIDEBAR */}
            <div className="space-y-5">

              {/* TOP THEORIES */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-lg tracking-widest text-neon-yellow uppercase">🔍 Top Theories</h3>
                  <a href={`/${locale}/${tp}`} className="text-xs text-neon-cyan hover:underline">All →</a>
                </div>
                <div className="space-y-2">
                  {topTheories.length > 0 ? topTheories.map(theory => {
                    const score = Math.round(theory.credibility_score ?? 50);
                    const scoreColor = score >= 70 ? 'text-emerald-400' : score >= 40 ? 'text-neon-yellow' : 'text-red-400';
                    return (
                      <a
                        key={theory.id}
                        href={`/${locale}/${tp}/${theory.id}`}
                        className="block glass rounded-xl border border-white/6 p-3 hover:border-neon-yellow/20 transition-all group"
                      >
                        <h4 className="text-sm font-medium text-ink group-hover:text-neon-yellow transition-colors line-clamp-2 leading-snug mb-2">
                          {theory.title}
                        </h4>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 rounded-full bg-white/6 overflow-hidden">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${score}%`,
                                background: score >= 70 ? '#22c55e' : score >= 40 ? '#ffd37a' : '#ef4444',
                                transition: 'width 0.6s ease',
                              }}
                            />
                          </div>
                          <span className={`text-[0.65rem] font-mono font-bold tabular-nums shrink-0 ${scoreColor}`}>{score}%</span>
                        </div>
                      </a>
                    );
                  }) : (
                    <div className="glass rounded-xl p-4 border border-white/6 text-center text-sm text-ink-muted">No theories yet.</div>
                  )}
                  <a href={`/${locale}/${tp}`} className="block text-center text-xs text-neon-cyan hover:underline py-1">
                    Submit a Theory →
                  </a>
                </div>
              </div>

              {/* TOP MEMBERS */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-lg tracking-widest text-neon-cyan uppercase">🏆 Top Members</h3>
                  <a href={`/${locale}/${lp}`} className="text-xs text-neon-cyan hover:underline">All →</a>
                </div>
                <div className="glass rounded-xl border border-white/8 overflow-hidden">
                  {topUsers.length > 0 ? topUsers.map((user, i) => (
                    <a
                      key={user.id}
                      href={`/${locale}/profile/${user.username}`}
                      className="flex items-center gap-3 p-3 hover:bg-white/4 transition-colors border-b border-white/5 last:border-0 group"
                    >
                      <span className="font-mono text-xs text-ink-muted w-5 text-center tabular-nums shrink-0">
                        {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`}
                      </span>
                      {user.avatar_url ? (
                        <img src={user.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover shrink-0" loading="lazy" />
                      ) : (
                        <span className="w-7 h-7 rounded-full bg-neon-gradient flex items-center justify-center text-[0.6rem] font-bold text-bg shrink-0">
                          {(user.display_name ?? user.username)[0].toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-ink group-hover:text-neon-yellow transition-colors truncate">
                          {user.display_name ?? user.username}
                        </div>
                        <div className="text-[0.6rem] text-neon-cyan">{getRankName(user.level)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-neon-yellow">{user.xp?.toLocaleString()}</div>
                        <div className="text-[0.58rem] text-ink-muted">XP</div>
                      </div>
                    </a>
                  )) : (
                    <div className="p-6 text-center text-sm text-ink-muted">No members yet.</div>
                  )}
                </div>
              </div>

              {/* JOIN CTA */}
              <div
                className="glass rounded-xl border border-neon-cyan/15 p-4 sm:p-5 text-center"
                style={{ background: 'linear-gradient(135deg, rgba(93,242,255,0.04), rgba(255,125,102,0.04))' }}
              >
                <div className="text-3xl mb-2">🎮</div>
                <h3 className="font-display text-lg tracking-wide text-neon-yellow mb-1">Join the Community</h3>
                <p className="text-xs text-ink-muted mb-3 leading-relaxed">Post theories · Join discussions · Earn XP · Climb the leaderboard</p>
                <a href={`/${locale}/auth/register`} className="btn-neon text-sm py-2.5 block text-center">
                  Create Free Account
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  } catch {
    return null;
  }
}
