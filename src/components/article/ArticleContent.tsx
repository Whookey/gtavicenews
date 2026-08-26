import { useTranslations } from 'next-intl';
import { formatDate } from '@/lib/utils';
import { Badge } from '@/components/ui/Badge';
import { TrustBadge, TrustBanner } from '@/components/ui/TrustBadge';
import ShareButtons from './ShareButtons';
import ReadingProgress from './ReadingProgress';
import RelatedArticles from './RelatedArticles';
import AdSlot from '@/components/ads/AdSlot';
import { splitForInArticleAd } from '@/lib/article-split';
import type { ArticleDiscussion } from '@/lib/forum';
import type { Article, Locale } from '@/types';
import { SITE_URL } from '@/lib/seo';
import { forumPath } from '@/lib/paths';

const NEWS_PATH: Record<Locale, string> = {
  en: '/en/news', tr: '/tr/haberler', es: '/es/noticias', de: '/de/nachrichten',
};
const GUIDES_PATH: Record<Locale, string> = {
  en: '/en/guides', tr: '/tr/rehber', es: '/es/guia', de: '/de/leitfaden',
};

const GAME_LABELS: Record<string, string> = {
  gta_vi: 'GTA VI', gta_v: 'GTA V', gta_iv: 'GTA IV',
  san_andreas: 'San Andreas', vice_city: 'Vice City',
  liberty_city: 'Liberty City', gta_iii: 'GTA III', other: 'GTA',
};

interface ArticleContentProps {
  article: Article;
  related: Article[];
  locale: Locale;
  pathname: string;
  /** The forum thread opened for this article, when the pipeline made one. */
  discussion?: ArticleDiscussion | null;
}

export default function ArticleContent({
  article, related, locale, pathname, discussion = null,
}: ArticleContentProps) {
  const t = useTranslations();
  const { frontmatter, contentHtml, readingTime, section, sources } = article;

  // The in-content unit is the placement that earns most, but only when the
  // body can be cut without tearing it. splitForInArticleAd returns after: ''
  // whenever it cannot find a top-level paragraph boundary far enough in, and
  // then the article renders exactly as it did before.
  const inArticleSlot = process.env.NEXT_PUBLIC_ADSENSE_SLOT_IN_ARTICLE;
  const { before: bodyBefore, after: bodyAfter } = inArticleSlot
    ? splitForInArticleAd(contentHtml)
    : { before: contentHtml, after: '' };

  const basePath = section === 'news' ? NEWS_PATH[locale] : GUIDES_PATH[locale];
  const backLabel = section === 'news' ? t('article.backToNews') : t('article.backToGuides');
  const canonicalUrl = `${SITE_URL}${pathname}`;

  return (
    <>
      <ReadingProgress />

      {/* ── Hero ─────────────────────────────────────────────────── */}
      <div className="relative pt-24 pb-0 overflow-hidden">
        <div
          className="absolute inset-0 opacity-25"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(255,125,102,0.35) 0%, transparent 65%)' }}
          aria-hidden
        />
        <div className="absolute inset-0 grid-bg opacity-10 pointer-events-none" aria-hidden />

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6 pt-8 pb-6">
          {/* Breadcrumb */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 font-mono text-xs text-ink-dim mb-8 flex-wrap">
            <a href={`/${locale}`} className="hover:text-neon-yellow transition-colors">{t('nav.home')}</a>
            <span aria-hidden>/</span>
            <a href={basePath} className="hover:text-neon-yellow transition-colors">
              {section === 'news' ? t('nav.news') : t('nav.guides')}
            </a>
            <span aria-hidden>/</span>
            <span className="text-ink-muted truncate max-w-[16rem]">{frontmatter.title}</span>
          </nav>

          {/* Category + trust badges */}
          <div className="flex flex-wrap items-center gap-2 mb-5">
            {frontmatter.game_tag ? (
              <Badge variant="cyan">{GAME_LABELS[frontmatter.game_tag] ?? frontmatter.game_tag}</Badge>
            ) : (
              <Badge variant="pink">{frontmatter.category}</Badge>
            )}
            {frontmatter.trust_label && (
              <TrustBadge label={frontmatter.trust_label} />
            )}
            {frontmatter.tags.slice(0, 2).map(tag => (
              <Badge key={tag} variant="ghost">{tag}</Badge>
            ))}
          </div>

          {/* Title */}
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl tracking-wide text-ink mb-5 leading-[1.05]">
            {frontmatter.title}
          </h1>

          {/* Meta row */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-ink-muted text-sm font-mono mb-6">
            <span>
              {t('sections.author')}: <strong className="text-ink">{frontmatter.author}</strong>
            </span>
            <time dateTime={frontmatter.publishedAt}>
              {t('sections.published')}: {formatDate(frontmatter.publishedAt, locale)}
            </time>
            {frontmatter.updatedAt && (
              <time dateTime={frontmatter.updatedAt} className="text-neon-cyan/80">
                ↻ {t('sections.updated')}: {formatDate(frontmatter.updatedAt, locale)}
              </time>
            )}
            <span>{readingTime} {t('sections.readTime')}</span>
          </div>

          {/* Description lead */}
          <p className="text-ink-muted text-base sm:text-lg leading-relaxed border-l-2 border-neon-cyan/40 pl-4 mb-0">
            {frontmatter.description}
          </p>
        </div>
      </div>

      {/* ── Cover image — full bleed ──────────────────────────────── */}
      {frontmatter.cover && (
        <div className="w-full mb-0 mt-0">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 mt-8">
            <figure className="rounded-2xl overflow-hidden shadow-[0_24px_60px_rgba(0,0,0,0.5)] border border-white/8 relative">
              <img
                src={frontmatter.cover}
                alt={frontmatter.coverAlt ?? frontmatter.title}
                className="w-full h-auto object-cover"
                style={{ maxHeight: '520px', objectFit: 'cover' }}
                width={1200}
                height={675}
                loading="eager"
              />
              {/* Gradient overlay at bottom */}
              <div
                className="absolute bottom-0 left-0 right-0 h-24 pointer-events-none"
                style={{ background: 'linear-gradient(to top, rgba(8,19,26,0.6), transparent)' }}
              />
            </figure>
            {frontmatter.coverAlt && (
              <figcaption className="text-center text-xs font-mono text-ink-dim mt-2 tracking-wider">
                {frontmatter.coverAlt}
              </figcaption>
            )}
          </div>
        </div>
      )}

      {/* ── Article body ─────────────────────────────────────────── */}
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10">

        {/* Trust banner (rumor / speculation only) */}
        {frontmatter.trust_label && (
          <TrustBanner label={frontmatter.trust_label} locale={locale} />
        )}

        {/* Body HTML from Tiptap / admin editor */}
        <article
          className="article-prose"
          dangerouslySetInnerHTML={{ __html: bodyBefore }}
        />

        {bodyAfter && (
          <>
            <AdSlot slot={inArticleSlot} className="my-8" />
            <article
              className="article-prose"
              dangerouslySetInnerHTML={{ __html: bodyAfter }}
            />
          </>
        )}

        {/* Ad, directly under the body: the reader has finished the piece and is
            deciding what to do next, which is where a display unit earns most
            without interrupting the read. Deliberately not spliced into
            contentHtml — that string is arbitrary HTML and cutting it at a
            </p> can land inside a blockquote and break the markup. */}
        <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_BELOW_ARTICLE} />

        {/* ── Tags ───────────────────────────────────────────────── */}
        {frontmatter.tags.length > 0 && (
          <div className="mt-12 pt-8 border-t border-white/8">
            <p className="font-mono text-[0.65rem] tracking-widest uppercase text-ink-dim mb-3">
              {t('article.tags')}
            </p>
            <div className="flex flex-wrap gap-2">
              {frontmatter.tags.map(tag => (
                <Badge key={tag} variant="ghost">{tag}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* ── Sources ────────────────────────────────────────────── */}
        {sources && sources.length > 0 && (
          <div className="mt-10 pt-8 border-t border-white/8">
            <p className="font-display text-sm tracking-[0.3em] uppercase text-neon-yellow mb-4">
              {t('article.sources')}
            </p>
            <ul className="space-y-2">
              {sources
                .sort((a, b) => a.sort_order - b.sort_order)
                .map(src => (
                  <li key={src.id} className="flex items-start gap-3">
                    <span className="text-neon-cyan font-mono text-xs mt-0.5 shrink-0">↗</span>
                    <div className="min-w-0">
                      <a
                        href={src.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-sm text-neon-cyan hover:text-neon-yellow transition-colors truncate block"
                      >
                        {src.source_name}
                      </a>
                      {src.source_date && (
                        <time
                          dateTime={src.source_date}
                          className="text-ink-dim text-xs font-mono"
                        >
                          {formatDate(src.source_date, locale, 'dd MMM yyyy')}
                        </time>
                      )}
                    </div>
                  </li>
                ))}
            </ul>
          </div>
        )}

        {/* ── AI disclosure ──────────────────────────────────────────
            Stated on the article rather than buried in a policy page. The
            content is AI-drafted from the sources listed above, and a reader
            (or an ad-network reviewer) should be able to see that at the
            point of reading, not only if they go looking for it. */}
        <div className="mt-10 pt-8 border-t border-white/8">
          <p className="text-ink-dim text-xs leading-relaxed">
            {t('article.aiDisclosure')}{' '}
            <a
              href={`/${locale}/editorial-policy`}
              className="text-neon-cyan/80 hover:text-neon-cyan underline underline-offset-2"
            >
              {t('article.aiDisclosureLink')}
            </a>
          </p>
        </div>

        {/* ── Share ──────────────────────────────────────────────── */}
        <div className="mt-10 pt-8 border-t border-white/8">
          <p className="font-display text-base tracking-widest uppercase text-ink-muted mb-4">
            {t('article.shareArticle')}
          </p>
          <ShareButtons title={frontmatter.title} url={canonicalUrl} />
        </div>

        {/* ── Community CTA — session chaining ───────────────────── */}
        <div
          className="mt-10 rounded-2xl border border-neon-cyan/15 p-6 sm:p-8 text-center"
          style={{ background: 'linear-gradient(135deg, rgba(93,242,255,0.05) 0%, rgba(255,125,102,0.05) 100%)' }}
        >
          <p className="font-mono text-[0.65rem] tracking-[0.35em] uppercase text-neon-cyan mb-2">
            Vice City Community
          </p>
          <h3 className="font-display text-2xl sm:text-3xl tracking-wide text-neon-yellow mb-2">
            {locale === 'tr' ? 'Tartışmaya Katıl'
              : locale === 'es' ? 'Únete al Debate'
              : locale === 'de' ? 'An der Diskussion teilnehmen'
              : 'Join the Discussion'}
          </h3>
          <p className="text-ink-muted text-sm leading-relaxed max-w-sm mx-auto mb-5">
            {locale === 'tr' ? 'Teorilerini paylaş, oy ver ve topluluğun en aktif üyesi ol.'
              : locale === 'es' ? 'Comparte tus teorías, vota y conviértete en el miembro más activo de la comunidad.'
              : locale === 'de' ? 'Teile deine Theorien, stimme ab und werde das aktivste Mitglied der Community.'
              : 'Share your theories, vote on leaks, and become the most active member in the community.'}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <a href={`/${locale}/auth/register`} className="btn-neon text-sm px-6 py-2.5">
              {locale === 'tr' ? 'Ücretsiz Katıl'
                : locale === 'es' ? 'Unirse Gratis'
                : locale === 'de' ? 'Kostenlos beitreten'
                : 'Join Free'}
            </a>
            <a href={`/${locale}/${forumPath(locale)}`} className="btn-ghost text-sm px-6 py-2.5">
              {locale === 'tr' ? 'Forumu Gör →'
                : locale === 'es' ? 'Ver Foro →'
                : locale === 'de' ? 'Forum ansehen →'
                : 'Browse Forum →'}
            </a>
          </div>
        </div>

        {/* ── Back link ──────────────────────────────────────────── */}
        <div className="mt-8">
          <a
            href={basePath}
            className="inline-flex items-center gap-2 font-mono text-xs tracking-widest uppercase text-neon-cyan hover:text-neon-yellow transition-colors"
          >
            ← {backLabel}
          </a>
        </div>
      </div>

      {/* ── Related articles ─────────────────────────────────────── */}
      {/* The forum thread this article opened. */}
      {discussion && (
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 mb-12">
          <a
            href={`/${locale}/${forumPath(locale)}/${discussion.categorySlug}/${discussion.threadId}`}
            className="glass block rounded-2xl border border-white/10 hover:border-neon-cyan/40 p-5 transition-colors group"
          >
            <p className="font-mono text-[0.6rem] tracking-widest uppercase text-neon-cyan mb-2">
              {locale === 'tr' ? 'Bu haber forumda tartışılıyor'
                : locale === 'es' ? 'Esta noticia se debate en el foro'
                : locale === 'de' ? 'Diese Meldung wird im Forum diskutiert'
                : 'This story is being discussed'}
            </p>
            <p className="text-ink group-hover:text-neon-yellow transition-colors font-medium leading-snug">
              {discussion.title}
            </p>
            <p className="text-sm text-ink-muted mt-1.5">
              {discussion.replyCount}{' '}
              {locale === 'tr' ? 'yanıt · sen ne düşünüyorsun?'
                : locale === 'es' ? 'respuestas · ¿tú qué opinas?'
                : locale === 'de' ? 'Antworten · was meinst du?'
                : 'replies · what do you think?'}
            </p>
          </a>
        </div>
      )}

      {related.length > 0 && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 mb-16">
          <AdSlot slot={process.env.NEXT_PUBLIC_ADSENSE_SLOT_RELATED} />
          <RelatedArticles articles={related} locale={locale} />
        </div>
      )}
    </>
  );
}
