import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale } from '@/config/locales';
import { isRenderableImage } from '@/config/images';
import { getArticle, getRelatedArticles, getGames } from '@/lib/db/queries';
import {
  baseMetadata, canonical, languageAlternates,
  articleSchema, breadcrumbSchema, faqSchema, jsonLd,
} from '@/lib/seo';
import {
  Breadcrumbs, TrustBadge, RelativeTime, formatDate,
  StoryCard, Section,
} from '@/components/ui/primitives';
import AdSlot from '@/components/ads/AdSlot';
import ShareRow from '@/components/article/ShareRow';
import ViewBeacon from '@/components/article/ViewBeacon';
import { splitForInArticleAd } from '@/lib/article-split';

/**
 * The article page.
 *
 * Five minutes of ISR, tag-invalidated on revision. Articles are the long tail
 * that carries most of the site's traffic, and most of them do not change
 * between requests — serving them from cache is what keeps a launch-day spike
 * off the database entirely.
 */
export const revalidate = 300;

const articlePath = (locale: string, slug: string) => `/${locale}/news/${slug}`;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale, slug } = await params;
  const found = await getArticle(locale, slug);
  if (!found) return { title: 'Not found', robots: { index: false, follow: false } };

  const { article, alternates } = found;

  return baseMetadata({
    title: article.seo_title ?? article.title,
    description: article.seo_description ?? article.standfirst ?? article.summary,
    path: articlePath(locale, slug),
    locale,
    alternates: languageAlternates(alternates, articlePath),
    image: isRenderableImage(article.cover_url) ? article.cover_url : null,
    type: 'article',
    publishedTime: article.published_at ?? undefined,
    modifiedTime: article.updated_at,
    noindex: article.noindex,
  });
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  setRequestLocale(locale);

  const found = await getArticle(locale, slug);
  if (!found) notFound();

  const { article, sources, alternates } = found;

  const [related, games, t, tt, tn] = await Promise.all([
    getRelatedArticles(locale, article.id, article.game_key, article.tags ?? []),
    getGames(),
    getTranslations({ locale, namespace: 'article' }),
    getTranslations({ locale, namespace: 'trust' }),
    getTranslations({ locale, namespace: 'nav' }),
  ]);

  const game = games.find(g => g.key === article.game_key);
  const url = canonical(articlePath(locale, slug));
  const published = article.published_at ?? article.updated_at;
  // An "updated" line only earns its place when the update is real; a
  // timestamp that ticks on every re-save teaches readers to ignore it.
  const wasUpdated = Date.parse(article.updated_at) - Date.parse(published) > 6 * 3600_000;

  const { before, after } = splitForInArticleAd(article.body_html);

  const breadcrumbs = [
    { name: tn('home'), href: `/${locale}` },
    { name: tn('news'), href: `/${locale}/news` },
    ...(game ? [{ name: game.short_name, href: `/${locale}/games/${game.slug}` }] : []),
    { name: article.title },
  ];

  const faq = faqSchema(article.faq);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(articleSchema({
            title: article.title,
            description: article.seo_description ?? article.standfirst ?? article.summary,
            image: article.cover_url,
            url,
            datePublished: published,
            dateModified: article.updated_at,
            locale,
            contentType: article.content_type,
            wordCount: article.word_count,
            sources: sources.map(s => ({ url: s.source_url, publisher: s.publisher })),
          })),
        }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(breadcrumbSchema(
            breadcrumbs.filter(b => b.href).map(b => ({ name: b.name, url: canonical(b.href!) })),
          )),
        }}
      />
      {faq && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faq) }} />}

      <ViewBeacon articleId={article.id} />

      <div className="container-page py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-10 lg:gap-14">
          <article>
            <Breadcrumbs items={breadcrumbs} />

            <header className="mb-6">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                {game && (
                  <Link href={`/${locale}/games/${game.slug}`} className="kicker hover:underline">
                    {game.short_name}
                  </Link>
                )}
                <TrustBadge confirmation={article.confirmation} label={safeTrustLabel(tt, article.confirmation)} />
              </div>

              <h1 className="text-step-5 mb-4">{article.title}</h1>

              {(article.standfirst || article.summary) && (
                <p className="text-step-2 text-ink-2 leading-snug font-normal max-w-3xl">
                  {article.standfirst ?? article.summary}
                </p>
              )}

              <div className="meta mt-5 pt-4 border-t border-border">
                <span>{article.author_name}</span>
                <span className="meta-dot">
                  {t('published')} <RelativeTime iso={published} locale={locale} />
                </span>
                {wasUpdated && (
                  <span className="meta-dot">
                    {t('updated')} <RelativeTime iso={article.updated_at} locale={locale} />
                  </span>
                )}
                {article.word_count > 0 && (
                  <span className="meta-dot">{t('readingTime', { minutes: Math.max(1, Math.round(article.word_count / 220)) })}</span>
                )}
              </div>
            </header>

            {isRenderableImage(article.cover_url) && (
              <figure className="mb-8">
                <div className="thumb">
                  <Image
                    src={article.cover_url!}
                    alt={article.cover_alt ?? ''}
                    width={1200}
                    height={675}
                    priority
                    sizes="(max-width: 1024px) 100vw, 760px"
                    className="h-full w-full object-cover"
                  />
                </div>
                {/* Caption and credit, not caption alone. The caption says
                    what the picture shows; the credit says whose it is. A
                    reader looking at official Rockstar art above a story
                    Rockstar did not publish needs both to read the page
                    correctly. */}
                {(article.cover_alt || article.cover_credit) && (
                  <figcaption className="mt-2 text-step--1 text-ink-3">
                    {article.cover_alt}
                    {article.cover_credit && (
                      <span className="opacity-80">
                        {article.cover_alt ? ' · ' : ''}
                        Image: {article.cover_credit}
                      </span>
                    )}
                  </figcaption>
                )}
              </figure>
            )}

            {/* Body, split so one in-content unit sits at a paragraph break
                rather than being injected at a fixed pixel offset mid-sentence. */}
            <div className="prose" dangerouslySetInnerHTML={{ __html: before }} />
            {after && (
              <>
                <AdSlot placement="article-mid" />
                <div className="prose" dangerouslySetInnerHTML={{ __html: after }} />
              </>
            )}

            {article.faq && article.faq.length > 0 && (
              <section className="mt-12 max-w-measure">
                <h2 className="text-step-2 mb-4">{t('faq')}</h2>
                <dl className="space-y-5">
                  {article.faq.map((item, i) => (
                    <div key={i} className="border-b border-border pb-5 last:border-0">
                      <dt className="font-bold text-step-1 mb-1.5">{item.q}</dt>
                      <dd className="text-ink-2">{item.a}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {/* Sourcing, shown to the reader rather than buried in metadata.
                For a site written by an AI newsroom this is the load-bearing
                trust signal on the page: the reader can check every claim
                against the outlet it came from (#12, #58, #127). */}
            {sources.length > 0 && (
              <section className="mt-12 max-w-measure">
                <h2 className="text-step-1 mb-2">{t('sources')}</h2>
                <p className="text-step--1 text-ink-3 mb-4">{t('sourcesNote')}</p>
                <ol className="space-y-2.5">
                  {sources.map((s, i) => (
                    <li key={i} className="text-step--1">
                      <a
                        href={s.source_url}
                        rel="nofollow noopener"
                        target="_blank"
                        className="text-accent hover:underline font-medium"
                      >
                        {s.publisher ?? s.source_name}
                      </a>
                      {s.source_date && <span className="text-ink-3"> · {formatDate(s.source_date, locale)}</span>}
                      {s.claim && <p className="text-ink-3 mt-0.5">{s.claim}</p>}
                    </li>
                  ))}
                </ol>
                {article.last_verified_at && (
                  <p className="text-step--1 text-ink-3 mt-4">
                    {t('verifiedOn', { date: formatDate(article.last_verified_at, locale) })}
                  </p>
                )}
              </section>
            )}

            <ShareRow
              url={url}
              title={article.title}
              labels={{ share: t('share'), x: t('shareOnX'), copy: t('copyLink'), copied: t('copied') }}
            />

            <AdSlot placement="article-end" />
          </article>

          <aside className="lg:pt-10">
            <div className="lg:sticky lg:top-24 space-y-8">
              {related.length > 0 && (
                <div>
                  <div className="section-head">
                    <h2>{t('related')}</h2>
                  </div>
                  <div>
                    {related.slice(0, 5).map(a => (
                      <StoryRowCompact key={a.id} article={a} locale={locale} />
                    ))}
                  </div>
                </div>
              )}
              <AdSlot placement="sidebar" />
            </div>
          </aside>
        </div>

        {related.length > 3 && (
          <Section title={t('related')} className="mt-16 pt-10 border-t border-border">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
              {related.slice(0, 4).map(a => (
                <StoryCard
                  key={a.id}
                  article={a}
                  locale={locale}
                  gameName={games.find(g => g.key === a.game_key)?.short_name}
                />
              ))}
            </div>
          </Section>
        )}
      </div>
    </>
  );
}

function StoryRowCompact({ article, locale }: { article: { slug: string; title: string; published_at: string | null }; locale: string }) {
  return (
    <article className="py-3 border-b border-border last:border-0">
      <Link href={`/${locale}/news/${article.slug}`} className="card-link block">
        <h3 className="card-title text-step-0">{article.title}</h3>
        {article.published_at && (
          <p className="meta mt-1">
            <RelativeTime iso={article.published_at} locale={locale} />
          </p>
        )}
      </Link>
    </article>
  );
}

/**
 * Trust labels come from the message catalogue, but the stored confirmation is
 * database state and could in principle hold a value a catalogue has not
 * caught up with. Falling back to the built-in English label is better than
 * throwing on a page that is otherwise fine.
 */
function safeTrustLabel(t: (key: string) => string, confirmation: string): string | undefined {
  try {
    return t(confirmation);
  } catch {
    return undefined;
  }
}

