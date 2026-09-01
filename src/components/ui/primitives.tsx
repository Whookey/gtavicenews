import Link from 'next/link';
import Image from 'next/image';
import { getLocale } from '@/config/locales';
import { isRenderableImage } from '@/config/images';

/**
 * The primitive set.
 *
 * Deliberately one file of small pieces rather than a folder of one-component
 * files. V1 had 40 components for a site with six page types — a `TrustBadge`,
 * a `MiamiPageBanner`, a `NeonParticles`, an `XPProgressBar` — most used once
 * and several never. Fewer, more general pieces are easier to keep consistent
 * and much easier to delete (#74).
 */

// ─── Time ──────────────────────────────────────────────────────────────────

export function formatDate(iso: string, locale: string, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Intl.DateTimeFormat(getLocale(locale).dateLocale, {
    day: 'numeric', month: 'short', year: 'numeric', ...opts,
  }).format(new Date(iso));
}

/**
 * "3 hours ago" for anything recent, an absolute date beyond a week.
 *
 * Relative time is what makes a news site feel live, but it stops being useful
 * quickly: "8 months ago" tells a reader less than the actual date, and on an
 * evergreen guide it actively implies staleness.
 */
export function RelativeTime({ iso, locale, className = '' }: { iso: string; locale: string; className?: string }) {
  const then = new Date(iso);
  const diffMs = Date.now() - then.getTime();
  const minutes = Math.round(diffMs / 60_000);
  const rtf = new Intl.RelativeTimeFormat(getLocale(locale).dateLocale, { numeric: 'auto' });

  let label: string;
  if (minutes < 1) label = rtf.format(0, 'minute');
  else if (minutes < 60) label = rtf.format(-minutes, 'minute');
  else if (minutes < 1440) label = rtf.format(-Math.round(minutes / 60), 'hour');
  else if (minutes < 10080) label = rtf.format(-Math.round(minutes / 1440), 'day');
  else label = formatDate(iso, locale);

  // The machine-readable datetime stays absolute regardless of the label —
  // that is what schema.org and crawlers read.
  return <time dateTime={then.toISOString()} className={className}>{label}</time>;
}

// ─── Provenance badge ──────────────────────────────────────────────────────

const CONFIRMATION_LABELS: Record<string, { en: string; cls: string }> = {
  confirmed:   { en: 'Confirmed',   cls: 'badge-confirmed' },
  reported:    { en: 'Reported',    cls: 'badge-reported' },
  unconfirmed: { en: 'Unconfirmed', cls: 'badge-rumor' },
  speculation: { en: 'Analysis',    cls: 'badge-analysis' },
};

/**
 * How sure we are, stated on the card itself.
 *
 * This is a trust feature before it is a design one: a reader should be able
 * to tell a Rockstar announcement from a single-outlet rumour without opening
 * either. It renders only from the stored confirmation level, which is derived
 * from who actually carried the story (#13, #51, #127).
 */
export function TrustBadge({ confirmation, label }: { confirmation: string; label?: string }) {
  const conf = CONFIRMATION_LABELS[confirmation];
  if (!conf) return null;
  return <span className={`badge ${conf.cls}`}>{label ?? conf.en}</span>;
}

// ─── Cards ─────────────────────────────────────────────────────────────────

export interface CardArticle {
  slug: string;
  locale: string;
  title: string;
  standfirst: string | null;
  summary: string;
  cover_url: string | null;
  cover_alt: string | null;
  confirmation: string;
  game_key: string | null;
  published_at: string | null;
}

export function articleHref(locale: string, slug: string): string {
  return `/${locale}/news/${slug}`;
}

/**
 * The lead story. One per page, image-forward, the largest headline on screen.
 * `priority` on the image because this is nearly always the LCP element.
 */
export function LeadStory({ article, locale, gameName }: { article: CardArticle; locale: string; gameName?: string }) {
  return (
    <article>
      <Link href={articleHref(locale, article.slug)} className="card-link group block">
        {isRenderableImage(article.cover_url) && (
          <div className="thumb mb-4 sm:mb-5">
            <Image
              src={article.cover_url!}
              alt={article.cover_alt ?? ''}
              width={1200}
              height={675}
              priority
              sizes="(max-width: 1024px) 100vw, 66vw"
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="flex items-center gap-2 mb-2">
          {gameName && <span className="kicker">{gameName}</span>}
          <TrustBadge confirmation={article.confirmation} />
        </div>
        <h2 className="card-title text-step-4 mb-2">{article.title}</h2>
        {(article.standfirst || article.summary) && (
          <p className="text-ink-2 text-step-1 leading-snug line-clamp-3 max-w-3xl">
            {article.standfirst ?? article.summary}
          </p>
        )}
      </Link>
      {article.published_at && (
        <p className="meta mt-3">
          <RelativeTime iso={article.published_at} locale={locale} />
        </p>
      )}
    </article>
  );
}

/** The standard grid card. */
export function StoryCard({
  article, locale, gameName, showImage = true,
}: { article: CardArticle; locale: string; gameName?: string; showImage?: boolean }) {
  return (
    <article>
      <Link href={articleHref(locale, article.slug)} className="card-link group block">
        {showImage && isRenderableImage(article.cover_url) && (
          <div className="thumb mb-3">
            <Image
              src={article.cover_url!}
              alt={article.cover_alt ?? ''}
              width={600}
              height={338}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="h-full w-full object-cover"
              loading="lazy"
            />
          </div>
        )}
        {gameName && <span className="kicker">{gameName}</span>}
        <h3 className="card-title text-step-1 mt-1">{article.title}</h3>
      </Link>
      <p className="meta mt-2">
        {article.published_at && <RelativeTime iso={article.published_at} locale={locale} />}
        {article.confirmation !== 'reported' && <TrustBadge confirmation={article.confirmation} />}
      </p>
    </article>
  );
}

/**
 * A dense text row for "latest" lists.
 *
 * No image on purpose. A column of twelve thumbnails is slower, noisier and
 * scans worse than a column of twelve headlines, and headline scanning is what
 * a latest-news list is for.
 */
export function StoryRow({ article, locale, gameName }: { article: CardArticle; locale: string; gameName?: string }) {
  return (
    <article className="py-3.5 border-b border-border last:border-0">
      <Link href={articleHref(locale, article.slug)} className="card-link block">
        <div className="flex items-baseline gap-2 flex-wrap">
          {gameName && <span className="kicker">{gameName}</span>}
          {article.published_at && (
            <span className="meta">
              <RelativeTime iso={article.published_at} locale={locale} />
            </span>
          )}
        </div>
        <h3 className="card-title text-step-0 sm:text-step-1 mt-1">{article.title}</h3>
      </Link>
    </article>
  );
}

// ─── Section wrapper ───────────────────────────────────────────────────────

export function Section({
  title, href, linkLabel, children, className = '',
}: {
  title: string; href?: string; linkLabel?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <section className={className}>
      <div className="section-head">
        <h2>{title}</h2>
        {href && linkLabel && <Link href={href}>{linkLabel} →</Link>}
      </div>
      {children}
    </section>
  );
}

// ─── Breadcrumbs ───────────────────────────────────────────────────────────

export function Breadcrumbs({ items }: { items: Array<{ name: string; href?: string }> }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap items-center gap-1.5 text-step--1 text-ink-3">
        {items.map((item, i) => (
          <li key={i} className="flex items-center gap-1.5">
            {i > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="hover:text-accent">{item.name}</Link>
            ) : (
              <span className="text-ink-2">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

// ─── Empty state ───────────────────────────────────────────────────────────

export function EmptyState({ title, body, action }: { title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="py-16 text-center">
      <h2 className="text-step-2 mb-2">{title}</h2>
      <p className="text-ink-2 max-w-md mx-auto">{body}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
