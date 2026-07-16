export const revalidate = 900;

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL, buildFAQSchema, buildBreadcrumbSchema } from '@/lib/seo';
import { getArticlesByLocale } from '@/lib/content';
import { newsPath } from '@/lib/paths';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
import Countdown from '@/components/home/Countdown';
import ArticleGrid from '@/components/article/ArticleGrid';
import type { Locale } from '@/types';

interface Props {
  params: Promise<{ locale: string }>;
}

function L(loc: string, tr: string, es: string, de: string, en: string) {
  return loc === 'tr' ? tr : loc === 'es' ? es : loc === 'de' ? de : en;
}

export async function generateStaticParams() {
  return routing.locales.map(locale => ({ locale }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;

  const title = L(
    locale,
    'GTA 6 Çıkış Tarihi — 19 Kasım 2026 Geri Sayım',
    'Fecha de Lanzamiento de GTA 6 — Cuenta Atrás al 19 de Noviembre de 2026',
    'GTA 6 Release-Datum — Countdown zum 19. November 2026',
    'GTA 6 Release Date — Countdown to November 19, 2026',
  );
  const description = L(
    locale,
    'GTA 6 tam olarak ne zaman çıkıyor? Resmi çıkış tarihi, platformlar ve en son doğrulanmış haberlerle canlı geri sayım.',
    '¿Cuándo sale exactamente GTA 6? Cuenta atrás en vivo con la fecha de lanzamiento oficial, plataformas y las últimas noticias verificadas.',
    'Wann genau erscheint GTA 6? Live-Countdown mit offiziellem Release-Datum, Plattformen und den neuesten verifizierten News.',
    'When exactly does GTA 6 come out? Live countdown with the official release date, platforms, and the latest verified news.',
  );

  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/release-date`,
      languages: Object.fromEntries(
        routing.locales.map(l => [l, `${SITE_URL}/${l}/release-date`]),
      ),
    },
    openGraph: { title, description, type: 'website', url: `${SITE_URL}/${locale}/release-date` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function ReleaseDatePage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const allNews = await getArticlesByLocale('news', loc);
  const releaseNews = allNews
    .filter(a =>
      a.frontmatter.category === 'official_news' ||
      a.frontmatter.tags?.some(tg => /release|date|launch|price|platform/i.test(tg)),
    )
    .slice(0, 6);
  const latestNews = (releaseNews.length > 0 ? releaseNews : allNews).slice(0, 6);

  const faqItems = [
    {
      q: L(loc, 'GTA 6 tam olarak ne zaman çıkıyor?', '¿Cuándo sale exactamente GTA 6?', 'Wann genau erscheint GTA 6?', 'When exactly does GTA 6 come out?'),
      a: L(
        loc,
        'Rockstar Games, GTA VI\'nın 19 Kasım 2026 tarihinde çıkacağını resmi olarak duyurdu.',
        'Rockstar Games anunció oficialmente que GTA VI se lanzará el 19 de noviembre de 2026.',
        'Rockstar Games hat offiziell bestätigt, dass GTA VI am 19. November 2026 erscheint.',
        'Rockstar Games has officially confirmed that GTA VI will release on November 19, 2026.',
      ),
    },
    {
      q: L(loc, 'GTA 6 hangi platformlarda çıkacak?', '¿En qué plataformas saldrá GTA 6?', 'Für welche Plattformen erscheint GTA 6?', 'What platforms is GTA 6 releasing on?'),
      a: L(
        loc,
        'GTA VI, PlayStation 5 ve Xbox Series X|S için doğrulandı. PC sürümü için Rockstar henüz resmi bir tarih açıklamadı.',
        'GTA VI está confirmado para PlayStation 5 y Xbox Series X|S. Rockstar aún no ha anunciado una fecha oficial para PC.',
        'GTA VI ist für PlayStation 5 und Xbox Series X|S bestätigt. Für die PC-Version hat Rockstar noch kein offizielles Datum genannt.',
        'GTA VI is confirmed for PlayStation 5 and Xbox Series X|S. Rockstar has not yet announced an official PC release date.',
      ),
    },
    {
      q: L(loc, 'GTA 6 tarihi tekrar ertelenebilir mi?', '¿Podría retrasarse de nuevo la fecha de GTA 6?', 'Könnte sich das GTA 6-Datum erneut verschieben?', 'Could the GTA 6 release date slip again?'),
      a: L(
        loc,
        'Rockstar geçmişte bir kez erteleme yapmıştı. 19 Kasım 2026 şu an için resmi ve güncel tarihtir; bu sayfa değişiklik olursa güncellenecektir.',
        'Rockstar ya retrasó la fecha una vez en el pasado. El 19 de noviembre de 2026 es la fecha oficial vigente; esta página se actualizará si cambia.',
        'Rockstar hat den Termin in der Vergangenheit bereits einmal verschoben. Der 19. November 2026 ist das aktuell gültige offizielle Datum; diese Seite wird bei Änderungen aktualisiert.',
        'Rockstar has delayed the date once before. November 19, 2026 is the current official date — this page will be updated immediately if that changes.',
      ),
    },
    {
      q: L(loc, 'GTA 6 nerede geçiyor?', '¿Dónde se ambienta GTA 6?', 'Wo spielt GTA 6?', 'Where is GTA 6 set?'),
      a: L(
        loc,
        'GTA VI, kurgusal Leonida eyaletinde geçiyor ve Vice City\'yi (Miami\'den ilham alan) merkez alıyor. Ana karakterler Lucia Caminos ve Jason Duval.',
        'GTA VI se desarrolla en el estado ficticio de Leonida, centrado en Vice City (inspirada en Miami). Los protagonistas son Lucia Caminos y Jason Duval.',
        'GTA VI spielt im fiktiven Bundesstaat Leonida mit Vice City (inspiriert von Miami) im Zentrum. Die Hauptcharaktere sind Lucia Caminos und Jason Duval.',
        'GTA VI is set in the fictional state of Leonida, centered on Vice City (inspired by Miami). The protagonists are Lucia Caminos and Jason Duval.',
      ),
    },
  ];

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'GTAViceNews', url: `${SITE_URL}/${loc}` },
    { name: L(loc, 'Çıkış Tarihi', 'Fecha de Lanzamiento', 'Release-Datum', 'Release Date'), url: `${SITE_URL}/${loc}/release-date` },
  ]);
  const faqSchema = buildFAQSchema(faqItems);

  const confirmedFacts = [
    L(loc, '📅 Resmi çıkış tarihi: 19 Kasım 2026', '📅 Fecha oficial de lanzamiento: 19 de noviembre de 2026', '📅 Offizielles Release-Datum: 19. November 2026', '📅 Official release date: November 19, 2026'),
    L(loc, '🎮 Platformlar: PS5 ve Xbox Series X|S (doğrulandı)', '🎮 Plataformas: PS5 y Xbox Series X|S (confirmadas)', '🎮 Plattformen: PS5 und Xbox Series X|S (bestätigt)', '🎮 Platforms: PS5 and Xbox Series X|S (confirmed)'),
    L(loc, '🗺️ Konum: Leonida eyaleti ve Vice City', '🗺️ Ubicación: Estado de Leonida y Vice City', '🗺️ Setting: Bundesstaat Leonida und Vice City', '🗺️ Setting: Leonida state and Vice City'),
    L(loc, '👥 Ana karakterler: Lucia Caminos ve Jason Duval', '👥 Protagonistas: Lucia Caminos y Jason Duval', '👥 Hauptcharaktere: Lucia Caminos und Jason Duval', '👥 Protagonists: Lucia Caminos and Jason Duval'),
    L(loc, '💻 PC sürümü: Henüz tarih açıklanmadı', '💻 Versión de PC: Fecha aún no anunciada', '💻 PC-Version: Datum noch nicht bekannt gegeben', '💻 PC version: Date not yet announced'),
  ];

  return (
    <div className="min-h-screen pt-20 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <MiamiPageBanner
        eyebrow="GTA VI"
        title={L(loc, 'ÇIKIŞ TARİHİ', 'FECHA DE LANZAMIENTO', 'RELEASE-DATUM', 'RELEASE DATE')}
        subtitle={L(
          loc,
          '19 Kasım 2026 — resmi olarak doğrulandı. Canlı geri sayımı takip et.',
          '19 de noviembre de 2026 — confirmado oficialmente. Sigue la cuenta atrás en vivo.',
          '19. November 2026 — offiziell bestätigt. Verfolge den Live-Countdown.',
          'November 19, 2026 — officially confirmed. Follow the live countdown.',
        )}
        accent="#ffd37a"
        accent2="#ff2d78"
        size="md"
      >
        <Countdown />
      </MiamiPageBanner>

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-14 space-y-14">
        {/* Confirmed facts */}
        <section>
          <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-yellow uppercase mb-5">
            {L(loc, 'Kesinleşenler', 'Lo Confirmado', 'Was bestätigt ist', "What's Confirmed")}
          </h2>
          <div className="glass rounded-2xl border border-white/10 p-5 sm:p-6">
            <ul className="space-y-3 text-ink text-sm sm:text-base">
              {confirmedFacts.map((fact, i) => (
                <li key={i} className="flex items-start gap-2 leading-relaxed">
                  <span>{fact}</span>
                </li>
              ))}
            </ul>
            <p className="text-ink-dim text-xs mt-5 font-mono">
              {L(
                loc,
                'Kaynak: Rockstar Games resmi duyuruları. Bu sayfa yeni bilgi geldikçe güncellenir.',
                'Fuente: anuncios oficiales de Rockstar Games. Esta página se actualiza con nueva información.',
                'Quelle: Offizielle Ankündigungen von Rockstar Games. Diese Seite wird bei neuen Informationen aktualisiert.',
                'Source: Rockstar Games official announcements. This page is updated as new information is confirmed.',
              )}
            </p>
          </div>
        </section>

        {/* Latest release news */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-cyan uppercase">
              {L(loc, 'Son Haberler', 'Últimas Noticias', 'Neueste News', 'Latest News')}
            </h2>
            <a href={`/${loc}/${newsPath(loc)}`} className="text-xs text-neon-cyan hover:underline font-mono">
              {L(loc, 'Tümü →', 'Ver todo →', 'Alle ansehen →', 'View all →')}
            </a>
          </div>
          <ArticleGrid articles={latestNews} locale={loc} />
        </section>

        {/* FAQ */}
        <section>
          <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-pink uppercase mb-5">
            {L(loc, 'Sık Sorulan Sorular', 'Preguntas Frecuentes', 'Häufige Fragen', 'Frequently Asked Questions')}
          </h2>
          <div className="space-y-3">
            {faqItems.map((item, i) => (
              <details key={i} className="glass rounded-xl border border-white/10 p-4 sm:p-5 group">
                <summary className="cursor-pointer font-medium text-ink text-sm sm:text-base list-none flex items-center justify-between gap-3">
                  {item.q}
                  <span className="text-neon-cyan shrink-0 group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p className="text-ink-muted text-sm mt-3 leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
