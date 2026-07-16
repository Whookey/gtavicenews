export const revalidate = 900;

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL, buildFAQSchema, buildBreadcrumbSchema } from '@/lib/seo';
import { getArticlesByLocale } from '@/lib/content';
import { newsPath } from '@/lib/paths';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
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
    'GTA 6 Haritası — Leonida ve Vice City Hakkında Bilinenler',
    'Mapa de GTA 6 — Todo lo Conocido sobre Leonida y Vice City',
    'GTA 6 Karte — Alles Bekannte über Leonida und Vice City',
    'GTA 6 Map — Everything Known About Leonida and Vice City',
  );
  const description = L(
    locale,
    'GTA VI\'nın geçtiği kurgusal Leonida eyaleti ve Vice City hakkında doğrulanmış bilgiler, konum karşılaştırmaları ve son haberler.',
    'Información confirmada sobre el estado ficticio de Leonida y Vice City, escenario de GTA VI, con comparaciones de localizaciones y últimas noticias.',
    'Bestätigte Informationen über den fiktiven Bundesstaat Leonida und Vice City, den Schauplatz von GTA VI, mit Standortvergleichen und aktuellen News.',
    'Confirmed information about Leonida, the fictional state where GTA VI is set, and Vice City — with real-world location comparisons and the latest news.',
  );
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/map`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/map`])),
    },
    openGraph: { title, description, type: 'website', url: `${SITE_URL}/${locale}/map` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function MapPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const allNews = await getArticlesByLocale('news', loc);
  const mapNews = allNews
    .filter(a => a.frontmatter.category === 'locations' || a.frontmatter.tags?.some(tg => /map|leonida|vice.?city/i.test(tg)))
    .slice(0, 6);
  const latestNews = (mapNews.length > 0 ? mapNews : allNews).slice(0, 6);

  const locations = [
    {
      name: L(loc, 'Vice City', 'Vice City', 'Vice City', 'Vice City'),
      desc: L(loc, 'Miami\'den ilham alan ana metropol; neon ışıklı sokaklar, plajlar ve gökdelenler.', 'La metrópoli principal inspirada en Miami; calles de neón, playas y rascacielos.', 'Die von Miami inspirierte Hauptmetropole mit Neonstraßen, Stränden und Wolkenkratzern.', 'The Miami-inspired main metropolis — neon-lit streets, beaches, and skyscrapers.'),
    },
    {
      name: L(loc, 'Leonida Eyaleti', 'Estado de Leonida', 'Bundesstaat Leonida', 'Leonida State'),
      desc: L(loc, 'Florida\'dan ilham alan kurgusal eyalet; bataklıklar, kırsal bölgeler ve kıyı kasabalarını kapsıyor.', 'El estado ficticio inspirado en Florida; incluye pantanos, zonas rurales y pueblos costeros.', 'Der von Florida inspirierte fiktive Bundesstaat mit Sümpfen, ländlichen Gebieten und Küstenstädten.', 'The fictionalized Florida-inspired state — spans swamps, rural areas, and coastal towns.'),
    },
  ];

  const faqItems = [
    {
      q: L(loc, 'GTA 6 haritası GTA V\'ten büyük mü olacak?', '¿El mapa de GTA 6 será más grande que el de GTA V?', 'Wird die GTA-6-Karte größer als die von GTA V sein?', 'Will the GTA 6 map be bigger than GTA V?'),
      a: L(
        loc,
        'Rockstar tam bir harita boyutu rakamı doğrulamadı. Fragmanlar geniş, çeşitli bir bölge gösteriyor; kesin büyüklük çıkışa kadar doğrulanmayacak.',
        'Rockstar no ha confirmado una cifra exacta del tamaño del mapa. Los tráilers muestran una región amplia y variada; el tamaño exacto no se confirmará hasta el lanzamiento.',
        'Rockstar hat keine genaue Kartengröße bestätigt. Die Trailer zeigen eine große, abwechslungsreiche Region; die genaue Größe wird erst zum Release bestätigt.',
        "Rockstar has not confirmed an exact map size figure. Trailers show a large, varied region — the precise size won't be confirmed until launch.",
      ),
    },
    {
      q: L(loc, 'Leonida gerçek bir yer mi?', '¿Leonida es un lugar real?', 'Ist Leonida ein echter Ort?', 'Is Leonida a real place?'),
      a: L(
        loc,
        'Hayır, Leonida kurgusal bir eyalettir ve gerçek Florida\'dan ilham almıştır — GTA serisinin gerçek dünya şehirlerini kurgusal muadillere dönüştürme geleneğini takip eder.',
        'No, Leonida es un estado ficticio inspirado en la Florida real, siguiendo la tradición de la saga GTA de convertir ciudades reales en equivalentes ficticios.',
        'Nein, Leonida ist ein fiktiver Bundesstaat, inspiriert vom echten Florida — in der Tradition der GTA-Reihe, reale Städte in fiktive Pendants zu verwandeln.',
        "No, Leonida is a fictional state inspired by the real Florida — following the GTA series' tradition of turning real-world cities into fictional counterparts.",
      ),
    },
  ];

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'GTAViceNews', url: `${SITE_URL}/${loc}` },
    { name: L(loc, 'Harita', 'Mapa', 'Karte', 'Map'), url: `${SITE_URL}/${loc}/map` },
  ]);
  const faqSchema = buildFAQSchema(faqItems);

  return (
    <div className="min-h-screen pt-20 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <MiamiPageBanner
        eyebrow="GTA VI"
        title={L(loc, 'HARİTA: LEONIDA', 'MAPA: LEONIDA', 'KARTE: LEONIDA', 'MAP: LEONIDA')}
        subtitle={L(
          loc,
          'Vice City\'den bataklıklara — Leonida eyaleti hakkında bilinen her şey.',
          'De Vice City a los pantanos — todo lo que se sabe sobre el estado de Leonida.',
          'Von Vice City bis zu den Sümpfen — alles Bekannte über den Bundesstaat Leonida.',
          'From Vice City to the swamps — everything known about Leonida state.',
        )}
        accent="#5df2ff"
        accent2="#ffd37a"
        size="md"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-14 space-y-14">
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {locations.map((loc2) => (
            <div key={loc2.name} className="glass rounded-2xl border border-white/10 p-6">
              <h2 className="font-display text-xl tracking-wide text-neon-cyan mb-2">{loc2.name}</h2>
              <p className="text-ink-muted text-sm leading-relaxed">{loc2.desc}</p>
            </div>
          ))}
        </section>

        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-yellow uppercase">
              {L(loc, 'Harita Haberleri', 'Noticias del Mapa', 'Karten-News', 'Map News')}
            </h2>
            <a href={`/${loc}/${newsPath(loc)}`} className="text-xs text-neon-cyan hover:underline font-mono">
              {L(loc, 'Tümü →', 'Ver todo →', 'Alle ansehen →', 'View all →')}
            </a>
          </div>
          <ArticleGrid articles={latestNews} locale={loc} />
        </section>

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
