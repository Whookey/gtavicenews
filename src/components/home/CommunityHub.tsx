import { createClient } from '@supabase/supabase-js';
import { formatDistanceToNow } from 'date-fns';
import { forumPath, leaderboardPath } from '@/lib/paths';
import type { Locale, ForumThread, UserProfile } from '@/types';
import { getRankName } from '@/types';
import AuthAwareCTA from '@/components/auth/AuthAwareCTA';

interface Props { locale: Locale }

function getSB() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export default async function CommunityHub({ locale }: Props) {
  const sb = getSB();
  const fp = forumPath(locale);
  const lp = leaderboardPath(locale);

  if (!sb) return null;

  try {
    const [hotRes, topUsersRes, membersRes, threadsRes] = await Promise.all([
      sb.from('forum_threads')
        .select('id, title, reply_count, view_count, vote_score, created_at, author:profiles!forum_threads_author_id_fkey(username,display_name,avatar_url,level), category:forum_categories(slug,icon,color,name_en,name_tr,name_es,name_de)')
        .eq('locale', locale)
        .eq('status', 'published')
        .eq('is_shadow_banned', false)
        .order('vote_score', { ascending: false })
        .order('last_reply_at', { ascending: false })
        .limit(6),
      sb.from('profiles')
        .select('id, username, display_name, avatar_url, level, xp, post_count, theory_count')
        .order('xp', { ascending: false })
        .limit(5),
      sb.from('profiles').select('id', { count: 'exact', head: true }),
      sb.from('forum_threads').select('id', { count: 'exact', head: true }).eq('locale', locale).eq('status', 'published'),
    ]);

    const hotThreads = (hotRes.data ?? []) as unknown as ForumThread[];
    const topUsers = (topUsersRes.data ?? []) as unknown as UserProfile[];
    const memberCount = membersRes.count ?? 0;
    const threadCount = threadsRes.count ?? 0;

    return (
      <section className="py-12 sm:py-16 border-t border-white/6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="live-dot" aria-hidden />
                <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase text-neon-cyan">Live Community</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl tracking-wider text-neon-yellow">VICE CITY HUB</h2>
            </div>
            <div className="flex items-center gap-5 sm:gap-6 shrink-0">
              {[
                { label: locale === 'tr' ? 'Üyeler' : locale === 'es' ? 'Miembros' : locale === 'de' ? 'Mitglieder' : 'Members', value: memberCount, color: 'text-neon-yellow' },
                { label: locale === 'tr' ? 'Başlıklar' : locale === 'es' ? 'Hilos' : locale === 'de' ? 'Threads' : 'Threads', value: threadCount, color: 'text-neon-cyan' },
              ].map(s => (
                <div key={s.label} className="text-center">
                  <div className={`font-display text-2xl font-bold ${s.color}`}>{s.value.toLocaleString()}</div>
                  <div className="text-[0.6rem] font-mono uppercase tracking-wider text-ink-muted">{s.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

            {/* HOT DISCUSSIONS */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-display text-lg tracking-widest text-neon-pink uppercase">🔥 {
                  locale === 'tr' ? 'Sıcak Tartışmalar'
                  : locale === 'es' ? 'Debates Calientes'
                  : locale === 'de' ? 'Heiße Diskussionen'
                  : 'Hot Discussions'
                }</h3>
                <a href={`/${locale}/${fp}`} className="text-xs text-neon-cyan hover:underline">
                  {locale === 'tr' ? 'Tümünü gör →' : locale === 'es' ? 'Ver todo →' : locale === 'de' ? 'Alle ansehen →' : 'View all →'}
                </a>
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
                            className="text-lg w-9 h-9 flex items-center justify-center rounded-lg shrink-0"
                            style={{ background: `${cat.color}18` }}
                            aria-hidden
                          >
                            {cat.icon}
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="text-sm font-medium text-ink group-hover:text-neon-yellow transition-colors line-clamp-2 leading-snug mb-1">
                            {thread.title}
                          </h4>
                          <div className="flex flex-wrap items-center gap-1.5 text-[0.63rem] text-ink-muted">
                            {author && <span className="text-neon-cyan">{author.display_name ?? author.username}</span>}
                            {catName && <><span>·</span><span>{catName}</span></>}
                            <span>·</span>
                            <span>💬 {thread.reply_count}</span>
                            {(thread.vote_score ?? 0) > 0 && (
                              <span className="text-neon-yellow">· +{thread.vote_score}</span>
                            )}
                          </div>
                        </div>
                        <time className="text-[0.6rem] text-ink-muted shrink-0 hidden sm:block" dateTime={thread.created_at}>
                          {formatDistanceToNow(new Date(thread.created_at), { addSuffix: true })}
                        </time>
                      </a>
                    );
                  })}
                </div>
              ) : (
                <div className="glass rounded-xl p-8 border border-white/6 text-center">
                  <p className="text-ink-muted text-sm mb-3">
                    {locale === 'tr' ? 'Henüz tartışma yok.' : locale === 'es' ? 'Aún no hay debates.' : locale === 'de' ? 'Noch keine Diskussionen.' : 'No discussions yet.'}
                  </p>
                  <a href={`/${locale}/${fp}`} className="btn-neon text-sm py-2 px-5 inline-block">
                    {locale === 'tr' ? 'İlk tartışmayı başlat' : locale === 'es' ? 'Iniciar debate' : locale === 'de' ? 'Erste Diskussion starten' : 'Start a Discussion'}
                  </a>
                </div>
              )}

              <a href={`/${locale}/${fp}`} className="btn-ghost w-full mt-3 text-sm py-2.5 text-center block">
                {locale === 'tr' ? 'Foruma Git →' : locale === 'es' ? 'Ir al Foro →' : locale === 'de' ? 'Zum Forum →' : 'Go to Forum →'}
              </a>
            </div>

            {/* SIDEBAR */}
            <div className="space-y-5">
              {/* Top Members */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="font-display text-lg tracking-widest text-neon-cyan uppercase">🏆 {
                    locale === 'tr' ? 'En İyi Üyeler'
                    : locale === 'es' ? 'Mejores Miembros'
                    : locale === 'de' ? 'Top Mitglieder'
                    : 'Top Members'
                  }</h3>
                  <a href={`/${locale}/${lp}`} className="text-xs text-neon-cyan hover:underline">
                    {locale === 'tr' ? 'Tüm liste →' : locale === 'es' ? 'Lista completa →' : locale === 'de' ? 'Alle →' : 'Full list →'}
                  </a>
                </div>
                <div className="glass rounded-xl border border-white/8 overflow-hidden">
                  {topUsers.length > 0 ? topUsers.map((user, i) => (
                    <a
                      key={user.id}
                      href={`/${locale}/profile/${user.username}`}
                      className="flex items-center gap-3 p-3 hover:bg-white/4 transition-colors border-b border-white/5 last:border-0 group"
                    >
                      <span className="font-mono text-xs text-ink-muted w-5 text-center shrink-0">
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
                        <div className="text-[0.58rem] text-neon-cyan">{getRankName(user.level)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-mono font-bold text-neon-yellow">{user.xp?.toLocaleString()}</div>
                        <div className="text-[0.55rem] text-ink-muted">XP</div>
                      </div>
                    </a>
                  )) : (
                    <div className="p-6 text-center text-sm text-ink-muted">
                      {locale === 'tr' ? 'Henüz üye yok.' : locale === 'es' ? 'Aún no hay miembros.' : locale === 'de' ? 'Noch keine Mitglieder.' : 'No members yet.'}
                    </div>
                  )}
                </div>
              </div>

              {/* Join CTA — only shown when logged out */}
              <AuthAwareCTA
                locale={locale}
                guestContent={
                  <div
                    className="glass rounded-xl border border-neon-cyan/15 p-4 sm:p-5 text-center"
                    style={{ background: 'linear-gradient(135deg, rgba(93,242,255,0.04), rgba(255,125,102,0.04))' }}
                  >
                    <div className="text-3xl mb-2">🎮</div>
                    <h3 className="font-display text-lg tracking-wide text-neon-yellow mb-1">
                      {locale === 'tr' ? 'Topluluğa Katıl' : locale === 'es' ? 'Únete a la Comunidad' : locale === 'de' ? 'Der Community beitreten' : 'Join the Community'}
                    </h3>
                    <p className="text-xs text-ink-muted mb-3 leading-relaxed">
                      {locale === 'tr' ? 'Teoriler yaz · Tartış · XP kazan · Liderlik tablosuna çık'
                      : locale === 'es' ? 'Publica teorías · Debate · Gana XP · Sube al ranking'
                      : locale === 'de' ? 'Theorien posten · Diskutieren · XP verdienen · Rangliste erklimmen'
                      : 'Post theories · Join discussions · Earn XP · Climb the leaderboard'}
                    </p>
                    <a href={`/${locale}/auth/register`} className="btn-neon text-sm py-2.5 block text-center mb-2">
                      {locale === 'tr' ? 'Ücretsiz Hesap Oluştur' : locale === 'es' ? 'Crear Cuenta Gratis' : locale === 'de' ? 'Kostenloses Konto erstellen' : 'Create Free Account'}
                    </a>
                    <a href={`/${locale}/auth/login`} className="text-xs text-neon-cyan hover:underline">
                      {locale === 'tr' ? 'Zaten hesabın var mı? Giriş yap' : locale === 'es' ? '¿Ya tienes cuenta? Iniciar sesión' : locale === 'de' ? 'Schon Konto? Anmelden' : 'Already have an account? Sign in'}
                    </a>
                  </div>
                }
                authContent={
                  <div className="glass rounded-xl border border-neon-cyan/15 p-4 text-center" style={{ background: 'linear-gradient(135deg, rgba(93,242,255,0.04), rgba(255,125,102,0.04))' }}>
                    <div className="text-2xl mb-2">⚡</div>
                    <p className="text-sm text-neon-yellow font-display tracking-wide mb-1">
                      {locale === 'tr' ? 'Aktif Üyesin!' : locale === 'es' ? '¡Eres miembro activo!' : locale === 'de' ? 'Du bist aktives Mitglied!' : "You're an active member!"}
                    </p>
                    <div className="flex gap-2 mt-2">
                      <a
                        href={`/${locale}/${locale === 'tr' ? 'haberler' : locale === 'es' ? 'noticias' : locale === 'de' ? 'nachrichten' : 'news'}`}
                        className="btn-neon text-xs py-2 flex-1 text-center"
                      >
                        📰 {locale === 'tr' ? 'Haberler' : locale === 'es' ? 'Noticias' : locale === 'de' ? 'Nachrichten' : 'News'}
                      </a>
                      <a
                        href={`/${locale}/${locale === 'tr' ? 'teoriler' : locale === 'es' ? 'teorias' : locale === 'de' ? 'theorien' : 'theories'}`}
                        className="btn-ghost text-xs py-2 flex-1 text-center"
                      >
                        🔍 {locale === 'tr' ? 'Teoriler' : locale === 'es' ? 'Teorías' : locale === 'de' ? 'Theorien' : 'Theories'}
                      </a>
                    </div>
                    <div className="mt-2">
                      <a href={`/${locale}/${forumPath(locale)}/create`} className="btn-ghost text-xs py-2 w-full text-center block">
                        + {locale === 'tr' ? 'Başlık Aç' : locale === 'es' ? 'Nuevo Hilo' : locale === 'de' ? 'Thread' : 'New Thread'}
                      </a>
                    </div>
                  </div>
                }
              />
            </div>
          </div>
        </div>
      </section>
    );
  } catch {
    return null;
  }
}
