import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { isLocale, LOCALE_CODES } from '@/config/locales';
import { getLegalPage, LEGAL_SLUGS } from '@/lib/legal-pages';
import { baseMetadata, staticAlternates } from '@/lib/seo';
import { Breadcrumbs, formatDate } from '@/components/ui/primitives';

/**
 * The trust pages, on one route.
 *
 * `[legal]` sits at the same level as `news`, `games`, `guides` and `search`.
 * Next resolves static segments before dynamic ones, so those routes are never
 * shadowed by this — but the allowlist below is what makes that safe rather
 * than merely true today: an unknown slug 404s instead of rendering an empty
 * page, so this can never become a catch-all that swallows a typo'd URL and
 * returns HTTP 200.
 */
export const revalidate = 86400;

export function generateStaticParams() {
  return LOCALE_CODES.flatMap(locale => LEGAL_SLUGS.map(legal => ({ locale, legal })));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; legal: string }>;
}): Promise<Metadata> {
  const { locale, legal } = await params;
  const page = getLegalPage(legal);
  if (!page) return { title: 'Not found', robots: { index: false, follow: false } };

  return baseMetadata({
    title: page.title,
    description: `${page.title} — GTAViceNews.`,
    path: `/${locale}/${legal}`,
    locale,
    alternates: staticAlternates(`/${legal}`),
  });
}

export default async function LegalRoute({
  params,
}: {
  params: Promise<{ locale: string; legal: string }>;
}) {
  const { locale, legal } = await params;
  if (!isLocale(locale)) notFound();

  const page = getLegalPage(legal);
  if (!page) notFound();

  setRequestLocale(locale);
  const tn = await getTranslations({ locale, namespace: 'nav' });
  const ta = await getTranslations({ locale, namespace: 'article' });

  return (
    <div className="container-page py-6 sm:py-10">
      <Breadcrumbs items={[{ name: tn('home'), href: `/${locale}` }, { name: page.title }]} />

      <article className="max-w-measure">
        <h1 className="text-step-4 mb-2">{page.title}</h1>
        <p className="meta mb-8 pb-5 border-b border-border">
          {ta('updated')} {formatDate(page.updated, locale)}
        </p>
        <div className="prose" dangerouslySetInnerHTML={{ __html: page.body }} />
      </article>
    </div>
  );
}
