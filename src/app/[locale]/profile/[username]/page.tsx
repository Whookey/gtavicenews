import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getUserProfile, getCurrentUser } from '@/lib/auth';
import { createClient } from '@supabase/supabase-js';
import { SITE_URL } from '@/lib/seo';
import { getRankName, getLevelFromXP, getXPProgress, BADGES } from '@/types';
import type { Locale, UserProfile } from '@/types';
import ProfileEditForm from '@/components/profile/ProfileEditForm';
import FollowButton from '@/components/profile/FollowButton';
import XPProgressBar from '@/components/gamification/XPProgressBar';

interface Props {
  params: Promise<{ locale: string; username: string }>;
  searchParams: Promise<{ tab?: string }>;
}

function getSupabase() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const profile = await getUserProfile(username);
  if (!profile) return { title: 'Profile Not Found' };
  return {
    title: `${profile.display_name ?? profile.username} — GTAViceNews`,
    description: profile.bio ?? `${profile.display_name ?? profile.username}'s profile on GTAViceNews`,
    alternates: { canonical: `${SITE_URL}/en/profile/${username}` },
    // Followed but not indexed. A profile is a username, an avatar and a few
    // counters — no search result should land here, and a crawler that finds
    // hundreds of them reads the site as mostly thin pages. `follow` stays on
    // so the links out to that user's actual posts still carry weight.
    robots: { index: false, follow: true },
  };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { locale, username } = await params;
  const { tab = 'posts' } = await searchParams;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const [profile, currentUser] = await Promise.all([
    getUserProfile(username),
    getCurrentUser(),
  ]);

  if (!profile) notFound();

  const isOwn = currentUser?.id === profile.id;
  const sb = getSupabase();

  const xpProgress = getXPProgress(profile.xp);
  const rankName = getRankName(profile.level);

  const [threadsRes, theoriesRes, achievementsRes, isFollowingRes] = await Promise.all([
    sb.from('forum_threads').select('*, category:forum_categories(slug, name_en, icon, color)')
      .eq('author_id', profile.id).eq('status', 'published').order('created_at', { ascending: false }).limit(10),
    sb.from('theories').select('*').eq('author_id', profile.id).eq('status', 'published')
      .order('credibility_score', { ascending: false }).limit(10),
    sb.from('user_achievements').select('*, achievement:achievements(*)')
      .eq('user_id', profile.id).order('earned_at', { ascending: false }),
    currentUser && !isOwn
      ? sb.from('user_follows').select('follower_id').eq('follower_id', currentUser.id).eq('following_id', profile.id).single()
      : Promise.resolve({ data: null }),
  ]);

  const threads = threadsRes.data ?? [];
  const theories = theoriesRes.data ?? [];
  const achievements = achievementsRes.data ?? [];
  const isFollowing = isFollowingRes.data !== null;

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  const forumBase = loc === 'es' ? 'foro' : 'forum';
  const theoriesBase = loc === 'tr' ? 'teoriler' : loc === 'es' ? 'teorias' : loc === 'de' ? 'theorien' : 'theories';

  const profileSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.display_name ?? profile.username,
    url: `${SITE_URL}/${locale}/profile/${username}`,
    image: profile.avatar_url,
    description: profile.bio,
  };

  const statsRow = [
    { label: L('Seviye', 'Nivel', 'Level', 'Level'), value: profile.level, color: '#ffd37a' },
    { label: 'XP', value: profile.xp.toLocaleString(), color: '#5df2ff' },
    { label: L('Gönderi', 'Publicaciones', 'Beiträge', 'Posts'), value: profile.post_count, color: '#ff7d66' },
    { label: L('Teoriler', 'Teorías', 'Theorien', 'Theories'), value: profile.theory_count, color: '#a78bfa' },
    { label: L('Takipçi', 'Seguidores', 'Follower', 'Followers'), value: profile.follower_count, color: '#22c55e' },
    { label: L('İtibar', 'Reputación', 'Ruf', 'Reputation'), value: profile.reputation, color: '#ffd37a' },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profileSchema) }} />

      <div className="min-h-screen">
        {/* Banner */}
        <div
          className="relative h-36 sm:h-52"
          style={{
            background: profile.banner_url
              ? `url(${profile.banner_url}) center/cover no-repeat`
              : 'linear-gradient(135deg, #08131a 0%, #0f2030 40%, #1a0a0a 100%)',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-t from-bg-deep/80 to-transparent" />
          <div className="absolute inset-0 grid-bg opacity-20" aria-hidden />
        </div>

        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          {/* Profile header */}
          <div className="relative -mt-16 sm:-mt-20 mb-8">
            <div className="flex items-end gap-4 sm:gap-6 flex-wrap">
              {/* Avatar */}
              <div className="relative shrink-0">
                {profile.avatar_url ? (
                  <img
                    src={profile.avatar_url}
                    alt={profile.display_name ?? profile.username}
                    className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl object-cover ring-4 ring-bg-deep border-2 border-neon-cyan/30"
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-2xl bg-neon-gradient ring-4 ring-bg-deep border-2 border-neon-cyan/30 flex items-center justify-center text-4xl font-bold text-bg">
                    {(profile.display_name ?? profile.username)[0].toUpperCase()}
                  </div>
                )}
                <span className="absolute -bottom-2 -right-2 flex items-center justify-center w-8 h-8 rounded-full bg-neon-gradient border-2 border-bg-deep text-bg text-xs font-bold font-mono">
                  {profile.level}
                </span>
              </div>

              {/* Name + rank */}
              <div className="flex-1 pb-2 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h1 className="font-display text-3xl sm:text-4xl tracking-wide text-ink truncate">
                    {profile.display_name ?? profile.username}
                  </h1>
                  {profile.is_admin && (
                    <span className="text-[0.6rem] font-mono tracking-widest bg-neon-yellow/15 border border-neon-yellow/40 text-neon-yellow px-2 py-0.5 rounded-full">ADMIN</span>
                  )}
                  {profile.is_moderator && (
                    <span className="text-[0.6rem] font-mono tracking-widest bg-neon-cyan/15 border border-neon-cyan/40 text-neon-cyan px-2 py-0.5 rounded-full">MOD</span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm text-ink-muted flex-wrap">
                  <span className="font-mono text-neon-cyan">@{profile.username}</span>
                  <span>·</span>
                  <span className="text-neon-pink font-medium">{rankName}</span>
                  <span>·</span>
                  <span>{L('Katıldı', 'Se unió', 'Beigetreten', 'Joined')} {formatDistanceToNow(new Date(profile.joined_at), { addSuffix: true })}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pb-2">
                {isOwn ? (
                  <a href={`/${loc}/profile/${username}/edit`} className="btn-ghost text-sm px-4 py-2">
                    {L('Profili Düzenle', 'Editar Perfil', 'Profil Bearbeiten', 'Edit Profile')}
                  </a>
                ) : currentUser ? (
                  <FollowButton
                    targetUserId={profile.id}
                    initialFollowing={isFollowing}
                    locale={loc}
                  />
                ) : (
                  <a href={`/${loc}/auth/login`} className="btn-ghost text-sm px-4 py-2">
                    {L('Takip Et', 'Seguir', 'Folgen', 'Follow')}
                  </a>
                )}
              </div>
            </div>

            {/* Bio */}
            {profile.bio && (
              <p className="mt-4 text-ink-muted leading-relaxed max-w-2xl">{profile.bio}</p>
            )}

            {/* Meta links */}
            <div className="flex flex-wrap items-center gap-4 mt-3 text-sm text-ink-muted">
              {profile.location && (
                <span className="flex items-center gap-1">📍 {profile.location}</span>
              )}
              {profile.website && (
                <a href={profile.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-neon-cyan transition-colors">
                  🔗 {profile.website.replace(/^https?:\/\//, '')}
                </a>
              )}
              {profile.twitter_handle && (
                <a href={`https://twitter.com/${profile.twitter_handle}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 hover:text-neon-cyan transition-colors">
                  𝕏 @{profile.twitter_handle}
                </a>
              )}
              {profile.favorite_character && (
                <span className="flex items-center gap-1">🎮 {L('Fav:', 'Fav:', 'Fav:', 'Fav:')} {profile.favorite_character}</span>
              )}
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mb-8">
            {statsRow.map(stat => (
              <div key={stat.label} className="glass rounded-xl border border-white/8 p-3 text-center">
                <div className="font-display text-2xl" style={{ color: stat.color }}>
                  {stat.value}
                </div>
                <div className="text-xs text-ink-muted mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* XP bar */}
          <div className="glass rounded-xl border border-white/8 p-4 mb-8">
            <div className="flex items-center justify-between mb-2 text-sm">
              <span className="text-neon-cyan font-mono font-bold">{L('Seviye', 'Nivel', 'Level', 'Level')} {profile.level} — {rankName}</span>
              <span className="text-ink-muted tabular-nums">{xpProgress.current} / {xpProgress.needed} XP</span>
            </div>
            <XPProgressBar pct={xpProgress.pct} />
            {profile.level < 10 && (
              <p className="text-xs text-ink-muted mt-2 text-right">
                {L('Seviye', 'Nivel', 'Level', 'Level')} {profile.level + 1}: {getRankName(profile.level + 1)}
              </p>
            )}
          </div>

          {/* Badges */}
          {profile.badge_ids.length > 0 && (
            <div className="mb-8">
              <h2 className="font-display text-xl tracking-widest text-neon-yellow uppercase mb-4">
                {L('Rozetler', 'Insignias', 'Abzeichen', 'Badges')}
              </h2>
              <div className="flex flex-wrap gap-3">
                {profile.badge_ids.map(badgeId => {
                  const badge = BADGES[badgeId];
                  if (!badge) return null;
                  return (
                    <div
                      key={badgeId}
                      title={badge.label}
                      className="flex items-center gap-2 glass rounded-full border px-3 py-1.5"
                      style={{ borderColor: `${badge.color}40` }}
                    >
                      <span>{badge.icon}</span>
                      <span className="text-xs font-medium" style={{ color: badge.color }}>{badge.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tabs */}
          <div className="flex gap-1 mb-6 border-b border-white/8 pb-0">
            {[
              { id: 'posts', label: `${L('Gönderiler', 'Publicaciones', 'Beiträge', 'Posts')} (${threads.length})` },
              { id: 'theories', label: `${L('Teoriler', 'Teorías', 'Theorien', 'Theories')} (${theories.length})` },
              { id: 'achievements', label: `${L('Başarılar', 'Logros', 'Erfolge', 'Achievements')} (${achievements.length})` },
            ].map(t => (
              <a
                key={t.id}
                href={`?tab=${t.id}`}
                className={`px-4 py-2.5 text-sm font-mono tracking-wider border-b-2 transition-all ${
                  tab === t.id
                    ? 'border-neon-cyan text-neon-cyan'
                    : 'border-transparent text-ink-muted hover:text-ink'
                }`}
              >
                {t.label}
              </a>
            ))}
          </div>

          {/* Posts tab */}
          {tab === 'posts' && (
            <div className="space-y-3 pb-20">
              {threads.length > 0 ? threads.map((thread: Record<string, unknown>) => {
                const cat = thread.category as { slug: string; name_en: string; icon: string; color: string } | null;
                return (
                  <div key={thread.id as string} className="glass rounded-xl border border-white/8 p-4 hover:border-neon-cyan/20 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {cat && (
                          <span className="text-xs font-mono text-ink-muted mb-1 block">
                            {cat.icon} {cat.name_en}
                          </span>
                        )}
                        <a
                          href={`/${loc}/${forumBase}/${cat?.slug ?? 'general'}/${thread.id as string}`}
                          className="font-medium text-ink hover:text-neon-yellow transition-colors"
                        >
                          {thread.title as string}
                        </a>
                      </div>
                      <span className="text-xs text-ink-muted shrink-0 mt-0.5">
                        {formatDistanceToNow(new Date(thread.created_at as string), { addSuffix: true })}
                      </span>
                    </div>
                    <div className="flex gap-3 mt-2 text-xs text-ink-muted">
                      <span>💬 {thread.reply_count as number}</span>
                      <span>👁 {thread.view_count as number}</span>
                      <span className={`${(thread.vote_score as number) >= 0 ? 'text-neon-yellow' : 'text-red-400'}`}>
                        {(thread.vote_score as number) > 0 ? '+' : ''}{thread.vote_score as number}
                      </span>
                    </div>
                  </div>
                );
              }) : (
                <div className="glass rounded-xl p-10 border border-white/8 text-center text-ink-muted">
                  {L('Henüz gönderi yok.', 'Sin publicaciones aún.', 'Noch keine Beiträge.', 'No posts yet.')}
                </div>
              )}
            </div>
          )}

          {/* Theories tab */}
          {tab === 'theories' && (
            <div className="space-y-3 pb-20">
              {theories.length > 0 ? theories.map((theory: Record<string, unknown>) => (
                <div key={theory.id as string} className="glass rounded-xl border border-white/8 p-4 hover:border-neon-yellow/20 transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <a
                        href={`/${loc}/${theoriesBase}/${theory.id as string}`}
                        className="font-medium text-ink hover:text-neon-yellow transition-colors"
                      >
                        {theory.title as string}
                      </a>
                      <p className="text-xs text-ink-muted mt-1 line-clamp-1">{theory.summary as string}</p>
                    </div>
                    <span className={`text-xs font-mono font-bold shrink-0 ${
                      (theory.credibility_score as number) >= 70 ? 'text-emerald-400' :
                      (theory.credibility_score as number) >= 40 ? 'text-neon-yellow' : 'text-red-400'
                    }`}>
                      {Math.round(theory.credibility_score as number)}%
                    </span>
                  </div>
                </div>
              )) : (
                <div className="glass rounded-xl p-10 border border-white/8 text-center text-ink-muted">
                  {L('Henüz teori yok.', 'Sin teorías aún.', 'Noch keine Theorien.', 'No theories yet.')}
                </div>
              )}
            </div>
          )}

          {/* Achievements tab */}
          {tab === 'achievements' && (
            <div className="pb-20">
              {achievements.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {achievements.map((ua: Record<string, unknown>) => {
                    const ach = ua.achievement as { id: string; name: string; description: string; icon: string; xp_reward: number; rarity: string } | null;
                    if (!ach) return null;
                    const rarityColor = ach.rarity === 'legendary' ? '#ffd37a' : ach.rarity === 'epic' ? '#a78bfa' : ach.rarity === 'rare' ? '#5df2ff' : '#c5d0d7';
                    const rarityLabel = ach.rarity === 'legendary' ? L('Efsanevi', 'Legendario', 'Legendär', 'Legendary')
                      : ach.rarity === 'epic' ? L('Epik', 'Épico', 'Episch', 'Epic')
                      : ach.rarity === 'rare' ? L('Nadir', 'Raro', 'Selten', 'Rare')
                      : L('Yaygın', 'Común', 'Häufig', 'Common');
                    return (
                      <div key={ua.achievement_id as string} className="glass rounded-xl border border-white/8 p-4 flex items-center gap-3">
                        <span className="text-3xl">{ach.icon}</span>
                        <div className="min-w-0">
                          <div className="font-medium text-ink" style={{ color: rarityColor }}>{ach.name}</div>
                          <p className="text-xs text-ink-muted">{ach.description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[0.6rem] font-mono uppercase tracking-wider" style={{ color: rarityColor }}>{rarityLabel}</span>
                            <span className="text-[0.6rem] text-neon-cyan">+{ach.xp_reward} XP</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="glass rounded-xl p-10 border border-white/8 text-center text-ink-muted">
                  {L('Henüz başarı yok. Gönderi paylaşmaya devam et!', 'Sin logros aún. ¡Sigue publicando!', 'Noch keine Erfolge. Weiter posten!', 'No achievements yet. Keep posting to earn them!')}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
