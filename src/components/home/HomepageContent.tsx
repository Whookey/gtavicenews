import { getFeaturedArticle, getLatestAcrossSections } from '@/lib/content';
import { forumPath, theoriesPath } from '@/lib/paths';
import FeaturedSection from './FeaturedSection';
import LatestNews from './LatestNews';
import type { Locale } from '@/types';

function emptyStateCopy(locale: Locale) {
  return {
    title: locale === 'tr' ? 'Yeni Başlıyoruz'
      : locale === 'es' ? 'Recién Empezamos'
      : locale === 'de' ? 'Gerade Gestartet'
      : 'Just Getting Started',
    body: locale === 'tr' ? 'İlk haberler çok yakında burada olacak. O zamana kadar foruma katıl veya bir teori paylaş.'
      : locale === 'es' ? 'Las primeras noticias llegarán muy pronto. Mientras tanto, únete al foro o comparte una teoría.'
      : locale === 'de' ? 'Die ersten News kommen bald. Bis dahin: Tritt dem Forum bei oder teile eine Theorie.'
      : "The first news stories are landing soon. In the meantime, join the forum or share a theory.",
    forum: locale === 'tr' ? 'Foruma Git' : locale === 'es' ? 'Ir al Foro' : locale === 'de' ? 'Zum Forum' : 'Visit the Forum',
    theories: locale === 'tr' ? 'Teori Paylaş' : locale === 'es' ? 'Publicar Teoría' : locale === 'de' ? 'Theorie posten' : 'Submit a Theory',
  };
}

export default async function HomepageContent({ locale }: { locale: Locale }) {
  const [featured, latest] = await Promise.all([
    getFeaturedArticle(locale),
    getLatestAcrossSections(locale, 4),
  ]);

  const latestNews = latest.filter(a => a.section === 'news');
  const isEmpty = !featured && latestNews.length === 0;
  const copy = emptyStateCopy(locale);

  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {isEmpty ? (
          <div className="glass rounded-2xl border border-neon-cyan/15 p-10 sm:p-14 text-center max-w-2xl mx-auto">
            <div className="text-4xl mb-4" aria-hidden>📰</div>
            <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-yellow uppercase mb-3">
              {copy.title}
            </h2>
            <p className="text-ink-muted text-sm leading-relaxed mb-6">{copy.body}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a href={`/${locale}/${forumPath(locale)}`} className="btn-neon text-sm py-2.5 px-5">{copy.forum}</a>
              <a href={`/${locale}/${theoriesPath(locale)}/create`} className="btn-ghost text-sm py-2.5 px-5">{copy.theories}</a>
            </div>
          </div>
        ) : (
          <>
            {featured && <FeaturedSection article={featured} locale={locale} />}
            {latestNews.length > 0 && <LatestNews articles={latestNews} locale={locale} />}
          </>
        )}
      </div>
    </section>
  );
}
