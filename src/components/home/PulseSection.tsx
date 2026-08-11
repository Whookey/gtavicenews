import { getTheories } from '@/lib/theories';
import { theoriesPath } from '@/lib/paths';
import TheoryCard from '@/components/theory/TheoryCard';
import PollWidget from './PollWidget';
import TrendingTopics from './TrendingTopics';
import type { Locale } from '@/types';

function label(locale: Locale) {
  return locale === 'tr' ? 'Son Teoriler' : locale === 'es' ? 'Últimas Teorías' : locale === 'de' ? 'Neueste Theorien' : 'Latest Theories';
}

// Never collapses to nothing — the poll/trending sidebar carries real,
// independently-useful content even on a freshly-launched, theory-free site.
export default async function PulseSection({ locale }: { locale: Locale }) {
  const { theories } = await getTheories(locale, 'new', 1, 3);
  const tp = theoriesPath(locale);

  return (
    <section className="py-12 sm:py-16 border-t border-white/6">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

          {/* Latest theories */}
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-pink uppercase">
                🔍 {label(locale)}
              </h2>
              {theories.length > 0 && (
                <a href={`/${locale}/${tp}`} className="text-xs text-neon-cyan hover:underline">
                  {locale === 'tr' ? 'Tümü →' : locale === 'es' ? 'Ver todo →' : locale === 'de' ? 'Alle ansehen →' : 'View all →'}
                </a>
              )}
            </div>
            {theories.length > 0 ? (
              <div className="grid gap-4">
                {theories.map(theory => (
                  <TheoryCard key={theory.id} theory={theory} locale={locale} />
                ))}
              </div>
            ) : (
              <div className="glass rounded-2xl border border-white/8 p-10 text-center">
                <div className="text-3xl mb-3" aria-hidden>🔍</div>
                <p className="text-ink-muted text-sm mb-4">
                  {locale === 'tr' ? 'Henüz teori yok — ilk teoriyi sen paylaş.'
                    : locale === 'es' ? 'Aún no hay teorías — sé el primero en publicar una.'
                    : locale === 'de' ? 'Noch keine Theorien — sei der Erste.'
                    : 'No theories yet — be the first to share one.'}
                </p>
                <a href={`/${locale}/${tp}/create`} className="btn-neon text-sm py-2 px-5 inline-block">
                  {locale === 'tr' ? 'Teori Paylaş' : locale === 'es' ? 'Publicar Teoría' : locale === 'de' ? 'Theorie posten' : 'Submit a Theory'}
                </a>
              </div>
            )}
          </div>

          {/* Sidebar: poll + trending */}
          <div className="space-y-6">
            <PollWidget locale={locale} />
            <TrendingTopics locale={locale} />
          </div>
        </div>
      </div>
    </section>
  );
}
