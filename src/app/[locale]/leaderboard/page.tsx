import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { createClient } from '@supabase/supabase-js';
import { SITE_URL } from '@/lib/seo';
import { getRankName } from '@/types';
import type { Locale, UserProfile } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ tab?: string }>;
}

function getSB() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  );
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const titles: Record<string, string> = {
    tr: 'Liderlik Tablosu — GTAViceNews',
    es: 'Clasificación — GTAViceNews',
    de: 'Bestenliste — GTAViceNews',
    en: 'Leaderboard — GTAViceNews',
  };
  const descs: Record<string, string> = {
    tr: 'GTA VI topluluğunun en iyi üyeleri XP, teori ve itibarla sıralanıyor.',
    es: 'Los mejores miembros de la comunidad GTA VI ordenados por XP, teorías y reputación.',
    de: 'Die besten GTA VI Community-Mitglieder nach XP, Theorien und Reputation gerankt.',
    en: 'Top GTA VI community members ranked by XP, theories, and reputation.',
  };
  return {
    title: titles[locale] ?? titles.en,
    description: descs[locale] ?? descs.en,
    alternates: { canonical: `${SITE_URL}/${locale}/leaderboard` },
  };
}

const MEDALS = ['🥇', '🥈', '🥉'];

export default async function LeaderboardPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { tab = 'xp' } = await searchParams;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  const TABS = [
    { id: 'xp',         label: L('⚡ XP Liderleri', '⚡ Líderes XP', '⚡ XP-Anführer', '⚡ XP Leaders'),    field: 'xp' },
    { id: 'theories',   label: L('🔍 En İyi Teorisyenler', '🔍 Mejores Teóricos', '🔍 Top-Theoretiker', '🔍 Top Theorists'),  field: 'theory_count' },
    { id: 'reputation', label: L('⭐ İtibar', '⭐ Reputación', '⭐ Ruf', '⭐ Reputation'),      field: 'reputation' },
  ] as const;

  const currentTab = TABS.find(t => t.id === tab) ?? TABS[0];
  const sb = getSB();

  const { data, error } = await sb
    .from('profiles')
    .select('*')
    .order(currentTab.field, { ascending: false })
    .limit(50);

  const leaders = (error ? [] : data ?? []) as UserProfile[];

  const valueLabel = (u: UserProfile) =>
    currentTab.id === 'xp' ? `${u.xp.toLocaleString()} XP`
    : currentTab.id === 'theories' ? `${u.theory_count} ${L('teori', 'teorías', 'Theorien', 'theories')}`
    : `${u.reputation} ${L('itibar', 'rep', 'Ruf', 'rep')}`;

  const unitLabel = currentTab.id === 'xp' ? 'XP'
    : currentTab.id === 'theories' ? L('teori', 'teorías', 'Theorien', 'theories')
    : L('itibar', 'rep', 'Ruf', 'rep');

  return (
    <div className="min-h-screen pt-20 pb-20">
      {/* Hero */}
      <section className="pb-10 overflow-hidden relative">
        <div className="absolute inset-0 grid-bg opacity-8 pointer-events-none" aria-hidden />
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-[0.62rem] tracking-[0.35em] uppercase text-neon-yellow">
              {L('Topluluk', 'Comunidad', 'Community', 'Community')}
            </span>
          </div>
          <h1 className="font-display text-5xl sm:text-6xl tracking-wider text-neon-yellow mb-2">
            {L('LİDERLİK', 'CLASIFICACIÓN', 'BESTENLISTE', 'LEADERBOARD')}
          </h1>
          <p className="text-ink-muted text-sm">
            {L(
              'En iyi GTA VI topluluk üyeleri katkı ve aktiviteye göre sıralanıyor.',
              'Los mejores miembros de la comunidad GTA VI clasificados por contribución.',
              'Die besten GTA VI Community-Mitglieder nach Beitrag und Aktivität.',
              'Top GTA VI community members, ranked by contribution and activity.'
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Tabs */}
        <div className="flex gap-1 mb-8 overflow-x-auto pb-1 scrollbar-hide">
          {TABS.map(t => (
            <a
              key={t.id}
              href={`?tab=${t.id}`}
              className={`px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-mono tracking-wider border transition-all whitespace-nowrap shrink-0 ${
                currentTab.id === t.id
                  ? 'bg-neon-yellow/10 border-neon-yellow/40 text-neon-yellow'
                  : 'border-white/10 text-ink-muted hover:border-white/20 hover:text-ink'
              }`}
            >
              {t.label}
            </a>
          ))}
        </div>

        {leaders.length === 0 ? (
          <div className="glass rounded-2xl p-16 border border-white/8 text-center">
            <p className="text-4xl mb-3">🏆</p>
            <h2 className="font-display text-2xl text-neon-yellow mb-2">
              {L('Henüz lider yok', 'Sin líderes aún', 'Noch keine Anführer', 'No leaders yet')}
            </h2>
            <p className="text-ink-muted">
              {L('Sıralarda yükselen ilk sen ol!', '¡Sé el primero en subir en las filas!', 'Sei der Erste, der die Ränge erklimmt!', 'Be the first to climb the ranks!')}
            </p>
            <a href={`/${loc}/auth/register`} className="btn-neon mt-6 inline-block">
              {L('Hemen Katıl', 'Únete ahora', 'Jetzt beitreten', 'Join Now')}
            </a>
          </div>
        ) : (
          <>
            {/* Top 3 */}
            {leaders.length >= 3 && (
              <div className="grid grid-cols-3 gap-2 sm:gap-4 mb-6">
                {[1, 0, 2].map(rank => {
                  const user = leaders[rank];
                  if (!user) return null;
                  const heights = { 0: 'pt-4', 1: 'pt-0', 2: 'pt-8' };
                  const golds = ['#c0c0c0', '#ffd37a', '#cd7f32'];
                  const goldColor = golds[rank];
                  return (
                    <div key={user.id} className={`${heights[rank as 0|1|2]} flex flex-col`}>
                      <a
                        href={`/${loc}/profile/${user.username}`}
                        className="flex flex-col items-center glass rounded-xl border border-white/8 p-3 sm:p-4 hover:border-white/20 transition-all text-center h-full"
                        style={{ borderColor: `${goldColor}25` }}
                      >
                        <div className="text-xl sm:text-2xl mb-1">{MEDALS[rank]}</div>
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt=""
                            className="w-10 h-10 sm:w-14 sm:h-14 rounded-full object-cover ring-2 mb-2"
                            style={{ ringColor: goldColor } as React.CSSProperties}
                            loading="lazy"
                          />
                        ) : (
                          <span className="w-10 h-10 sm:w-14 sm:h-14 rounded-full bg-neon-gradient flex items-center justify-center text-sm sm:text-lg font-bold text-bg mb-2">
                            {(user.display_name ?? user.username)[0].toUpperCase()}
                          </span>
                        )}
                        <div className="text-xs sm:text-sm font-medium text-ink truncate w-full">{user.display_name ?? user.username}</div>
                        <div className="text-[0.55rem] sm:text-xs text-neon-cyan mb-1 hidden sm:block">{getRankName(user.level)}</div>
                        <div className="font-mono text-xs sm:text-sm font-bold" style={{ color: goldColor }}>
                          {currentTab.id === 'xp' ? user.xp.toLocaleString()
                            : currentTab.id === 'theories' ? user.theory_count
                            : user.reputation}
                        </div>
                        <div className="text-[0.55rem] text-ink-muted">{unitLabel}</div>
                      </a>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full list */}
            <div className="space-y-2">
              {leaders.map((user, i) => (
                <a
                  key={user.id}
                  href={`/${loc}/profile/${user.username}`}
                  className="flex items-center gap-3 sm:gap-4 glass rounded-xl border border-white/6 p-3 sm:p-4 hover:border-neon-cyan/20 transition-all group"
                >
                  <span className="w-7 text-center font-mono text-xs font-bold tabular-nums text-ink-muted shrink-0">
                    {i < 3 ? MEDALS[i] : `${i + 1}.`}
                  </span>

                  {user.avatar_url ? (
                    <img src={user.avatar_url} alt="" className="w-9 h-9 sm:w-10 sm:h-10 rounded-full object-cover shrink-0" loading="lazy" />
                  ) : (
                    <span className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-neon-gradient flex items-center justify-center text-xs sm:text-sm font-bold text-bg shrink-0">
                      {(user.display_name ?? user.username)[0].toUpperCase()}
                    </span>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-ink group-hover:text-neon-yellow transition-colors truncate">
                        {user.display_name ?? user.username}
                      </span>
                      <span className="text-[0.6rem] text-neon-cyan hidden sm:inline">{getRankName(user.level)}</span>
                    </div>
                    <div className="text-[0.65rem] text-ink-muted">
                      Lv.{user.level} · {user.post_count} {L('gönderi', 'publicaciones', 'Beiträge', 'posts')}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono text-sm font-bold text-neon-yellow tabular-nums">
                      {currentTab.id === 'xp' ? user.xp.toLocaleString()
                        : currentTab.id === 'theories' ? user.theory_count
                        : user.reputation}
                    </div>
                    <div className="text-[0.6rem] text-ink-muted">{unitLabel}</div>
                  </div>
                </a>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
