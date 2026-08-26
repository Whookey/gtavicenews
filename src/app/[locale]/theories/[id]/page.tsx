import { notFound } from 'next/navigation';
import { formatDistanceToNow } from 'date-fns';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { getTheory, incrementTheoryViews } from '@/lib/theories';
import { getCurrentUser } from '@/lib/auth';
import { isBotRequest } from '@/lib/bot-detection';
import { SITE_URL } from '@/lib/seo';
import CredibilityVoting from '@/components/theory/CredibilityVoting';
import TheoryOwnerActions from '@/components/theory/TheoryOwnerActions';
import ExternalLinkWarning from '@/components/ui/ExternalLinkWarning';
import { getRankName } from '@/types';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string; id: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, id } = await params;
  const theory = await getTheory(id);
  if (!theory) return { title: 'Theory Not Found' };
  return {
    title: theory.title,
    description: theory.summary,
    alternates: { canonical: `${SITE_URL}/${locale}/theories/${id}` },
    openGraph: {
      title: theory.title,
      description: theory.summary,
      type: 'article',
      images: theory.cover_url ? [{ url: theory.cover_url }] : undefined,
      publishedTime: theory.created_at,
    },
  };
}

export default async function TheoryDetailPage({ params }: Props) {
  const { locale, id } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const user = await getCurrentUser();
  const theory = await getTheory(id, user?.id);
  if (!theory) notFound();

  if (!(await isBotRequest())) {
    incrementTheoryViews(theory.id);
  }

  const author = theory.author;
  const theoriesBase = loc === 'tr' ? 'teoriler' : loc === 'es' ? 'teorias' : loc === 'de' ? 'theorien' : 'theories';

  function L(tr: string, es: string, de: string, en: string) {
    return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
  }

  const theorySchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: theory.title,
    description: theory.summary,
    datePublished: theory.created_at,
    dateModified: theory.updated_at,
    author: author ? { '@type': 'Person', name: author.display_name ?? author.username } : undefined,
    image: theory.cover_url ?? undefined,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(theorySchema) }} />
      <ExternalLinkWarning locale={loc} />

      <div className="min-h-screen pt-20 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-2 text-sm text-ink-muted mb-6 flex-wrap" aria-label="Breadcrumb">
            <a href={`/${loc}/${theoriesBase}`} className="hover:text-neon-cyan transition-colors">
              {L('Teoriler', 'Teorías', 'Theorien', 'Theories')}
            </a>
            <span>›</span>
            <span className="text-ink truncate max-w-[240px]">{theory.title}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main */}
            <div className="lg:col-span-2">
              {/* Cover */}
              {theory.cover_url && (
                <div className="relative rounded-2xl overflow-hidden mb-6 aspect-video">
                  <img src={theory.cover_url} alt={theory.title} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-bg-deep/60 to-transparent" />
                </div>
              )}

              {/* Badges */}
              <div className="flex flex-wrap gap-2 mb-4">
                {theory.is_verified && (
                  <span className="text-[0.6rem] font-mono tracking-widest bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 px-2 py-0.5 rounded-full uppercase">
                    ✓ {L('Doğrulandı', 'Verificado', 'Verifiziert', 'Verified')}
                  </span>
                )}
                {theory.is_featured && (
                  <span className="text-[0.6rem] font-mono tracking-widest bg-neon-yellow/15 border border-neon-yellow/40 text-neon-yellow px-2 py-0.5 rounded-full uppercase">
                    ⭐ {L('Öne Çıkan', 'Destacado', 'Vorgestellt', 'Featured')}
                  </span>
                )}
                {theory.tags.map(tag => (
                  <span key={tag} className="text-[0.6rem] font-mono tracking-wider bg-white/4 border border-white/8 text-ink-muted px-1.5 py-0.5 rounded">
                    #{tag}
                  </span>
                ))}
              </div>

              <h1 className="font-display text-4xl sm:text-5xl tracking-wide text-neon-yellow mb-4 leading-tight">
                {theory.title}
              </h1>

              <p className="text-lg text-ink-muted leading-relaxed mb-6 border-l-2 border-neon-yellow/40 pl-4">
                {theory.summary}
              </p>

              {/* Author */}
              {author && (
                <div className="flex items-center gap-3 mb-8 pb-6 border-b border-white/8">
                  {author.avatar_url ? (
                    <img src={author.avatar_url} alt={author.username} className="w-12 h-12 rounded-full object-cover ring-2 ring-neon-cyan/20" />
                  ) : (
                    <span className="w-12 h-12 rounded-full bg-neon-gradient flex items-center justify-center text-sm font-bold text-bg">
                      {(author.display_name ?? author.username)[0].toUpperCase()}
                    </span>
                  )}
                  <div>
                    <a href={`/${loc}/profile/${author.username}`} className="text-sm font-medium text-ink hover:text-neon-yellow transition-colors">
                      {author.display_name ?? author.username}
                    </a>
                    <div className="flex items-center gap-2 text-xs text-ink-muted">
                      <span className="text-neon-cyan">{getRankName(author.level)}</span>
                      <span>·</span>
                      <time dateTime={theory.created_at}>
                        {formatDistanceToNow(new Date(theory.created_at), { addSuffix: true })}
                      </time>
                    </div>
                  </div>
                </div>
              )}

              {/* Body */}
              <div
                className="article-prose"
                dangerouslySetInnerHTML={{ __html: theory.body_html }}
              />
            </div>

            {/* Sidebar */}
            <aside className="space-y-5">
              {/* Credibility voting */}
              <CredibilityVoting
                theoryId={theory.id}
                initialLikely={theory.vote_likely}
                initialPossible={theory.vote_possible}
                initialFake={theory.vote_fake}
                userVerdict={theory.user_verdict ?? null}
                locale={loc}
              />

              {/* Stats */}
              <div className="glass rounded-xl border border-white/8 p-5">
                <h3 className="font-display text-lg tracking-wide text-neon-yellow mb-3">
                  {L('İstatistikler', 'Estadísticas', 'Statistiken', 'Stats')}
                </h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between text-ink-muted">
                    <span>{L('Görüntülenme', 'Vistas', 'Aufrufe', 'Views')}</span>
                    <span className="text-ink font-mono">{theory.view_count}</span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>{L('Toplam Oy', 'Votos totales', 'Stimmen gesamt', 'Total Votes')}</span>
                    <span className="text-ink font-mono">
                      {theory.vote_likely + theory.vote_possible + theory.vote_fake}
                    </span>
                  </div>
                  <div className="flex justify-between text-ink-muted">
                    <span>{L('İnanılırlık', 'Credibilidad', 'Glaubwürdigkeit', 'Credibility')}</span>
                    <span className={`font-mono font-bold ${
                      theory.credibility_score >= 70 ? 'text-emerald-400' :
                      theory.credibility_score >= 40 ? 'text-neon-yellow' : 'text-red-400'
                    }`}>
                      {Math.round(theory.credibility_score)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* Navigate back */}
              <a href={`/${loc}/${theoriesBase}`} className="btn-ghost w-full text-sm py-2 text-center block">
                ← {L('Tüm Teoriler', 'Todas las Teorías', 'Alle Theorien', 'All Theories')}
              </a>

              {/* Owner delete */}
              <TheoryOwnerActions
                theoryId={theory.id}
                authorId={theory.author_id}
                locale={loc}
                theoriesBase={theoriesBase}
              />
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}
