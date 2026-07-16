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
    'GTA 6 Karakterleri — Lucia Caminos ve Jason Duval',
    'Personajes de GTA 6 — Lucia Caminos y Jason Duval',
    'GTA 6 Charaktere — Lucia Caminos und Jason Duval',
    'GTA 6 Characters — Lucia Caminos and Jason Duval',
  );
  const description = L(
    locale,
    'GTA VI\'nın ana karakterleri Lucia Caminos ve Jason Duval hakkında bilinen her şey — hikayeleri, ilişkileri ve en son haberler.',
    'Todo lo que se sabe sobre Lucia Caminos y Jason Duval, los protagonistas de GTA VI — su historia, relación y las últimas noticias.',
    'Alles Bekannte über Lucia Caminos und Jason Duval, die Hauptcharaktere von GTA VI — ihre Geschichte, Beziehung und die neuesten News.',
    'Everything known about Lucia Caminos and Jason Duval, the protagonists of GTA VI — their story, relationship, and the latest news.',
  );
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/characters`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/characters`])),
    },
    openGraph: { title, description, type: 'website', url: `${SITE_URL}/${locale}/characters` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function CharactersPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const allNews = await getArticlesByLocale('news', loc);
  const characterNews = allNews
    .filter(a => a.frontmatter.category === 'characters' || a.frontmatter.tags?.some(tg => /lucia|jason|character/i.test(tg)))
    .slice(0, 6);
  const latestNews = (characterNews.length > 0 ? characterNews : allNews).slice(0, 6);

  const characters = [
    {
      name: 'Lucia Caminos',
      accent: '#ff2d78',
      tagline: L(loc, 'Hapisten yeni çıktı, tehlikeli bir hayata geri dönüyor', 'Recién salida de prisión, de vuelta a una vida peligrosa', 'Gerade aus dem Gefängnis entlassen, zurück in ein gefährliches Leben', 'Fresh out of prison, back into a dangerous life'),
      facts: [
        L(loc, 'GTA ana serisinde oynanabilir ilk kadın başkahraman', 'La primera protagonista jugable femenina en la saga principal de GTA', 'Die erste spielbare weibliche Hauptfigur in der GTA-Hauptreihe', 'The first playable female protagonist in the mainline GTA series'),
        L(loc, 'Hikaye, onun hapisten tahliyesiyle başlıyor', 'La historia comienza con su salida de prisión', 'Die Geschichte beginnt mit ihrer Entlassung aus dem Gefängnis', "The story opens with her release from prison"),
        L(loc, 'Jason ile birlikte suç dolu bir yolculuğa çıkıyor', 'Emprende un viaje criminal junto a Jason', 'Sie begibt sich gemeinsam mit Jason auf einen kriminellen Weg', 'She embarks on a crime spree alongside Jason'),
      ],
    },
    {
      name: 'Jason Duval',
      accent: '#5df2ff',
      tagline: L(loc, "Lucia'nın ortağı ve sevgilisi", 'Compañero y pareja de Lucia', "Lucias Partner und Freund", "Lucia's partner and boyfriend"),
      facts: [
        L(loc, 'Bonnie & Clyde tarzı bir düette Lucia ile birlikte hareket ediyor', 'Actúa junto a Lucia en un dúo al estilo Bonnie & Clyde', 'Er agiert mit Lucia in einem Duo im Bonnie-&-Clyde-Stil', 'Operates alongside Lucia in a Bonnie & Clyde-style duo'),
        L(loc, 'Vice City ve Leonida çevresinde soygunlara karışıyor', 'Se ve envuelto en atracos por Vice City y Leonida', 'Er ist in Raubüberfälle rund um Vice City und Leonida verwickelt', 'Gets pulled into heists across Vice City and Leonida'),
        L(loc, 'Fragmanlarda ikili arasındaki güven ve gerilim öne çıkıyor', 'Los tráilers destacan la confianza y tensión entre ambos', 'Die Trailer zeigen Vertrauen und Spannung zwischen den beiden', 'Trailers highlight the trust and tension between the pair'),
      ],
    },
  ];

  const faqItems = [
    {
      q: L(loc, 'GTA 6\'da kaç oynanabilir karakter var?', '¿Cuántos personajes jugables hay en GTA 6?', 'Wie viele spielbare Charaktere gibt es in GTA 6?', 'How many playable characters are in GTA 6?'),
      a: L(loc, 'Rockstar şimdiye kadar iki ana oynanabilir karakter doğruladı: Lucia Caminos ve Jason Duval.', 'Rockstar ha confirmado hasta ahora dos protagonistas jugables: Lucia Caminos y Jason Duval.', 'Rockstar hat bisher zwei spielbare Hauptcharaktere bestätigt: Lucia Caminos und Jason Duval.', 'Rockstar has confirmed two main playable characters so far: Lucia Caminos and Jason Duval.'),
    },
    {
      q: L(loc, 'Lucia ve Jason bir çift mi?', '¿Lucia y Jason son pareja?', 'Sind Lucia und Jason ein Paar?', 'Are Lucia and Jason a couple?'),
      a: L(loc, 'Evet, resmi fragmanlarda ikisi romantik bir ilişki içinde, Bonnie & Clyde tarzı bir suç ortaklığı yürütüyor olarak gösteriliyor.', 'Sí, los tráilers oficiales los muestran en una relación romántica y como socios criminales al estilo Bonnie & Clyde.', 'Ja, die offiziellen Trailer zeigen die beiden in einer romantischen Beziehung als kriminelles Duo im Bonnie-&-Clyde-Stil.', 'Yes, official trailers show them in a romantic relationship and as Bonnie & Clyde-style criminal partners.'),
    },
  ];

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'GTAViceNews', url: `${SITE_URL}/${loc}` },
    { name: L(loc, 'Karakterler', 'Personajes', 'Charaktere', 'Characters'), url: `${SITE_URL}/${loc}/characters` },
  ]);
  const faqSchema = buildFAQSchema(faqItems);

  return (
    <div className="min-h-screen pt-20 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <MiamiPageBanner
        eyebrow="GTA VI"
        title={L(loc, 'KARAKTERLER', 'PERSONAJES', 'CHARAKTERE', 'CHARACTERS')}
        subtitle={L(
          loc,
          'Vice City\'nin en tehlikeli ikilisi: Lucia Caminos ve Jason Duval.',
          'El dúo más peligroso de Vice City: Lucia Caminos y Jason Duval.',
          'Das gefährlichste Duo von Vice City: Lucia Caminos und Jason Duval.',
          "Vice City's most dangerous duo: Lucia Caminos and Jason Duval.",
        )}
        accent="#ff2d78"
        accent2="#5df2ff"
        size="md"
      />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-14 space-y-14">
        {/* Character profiles */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {characters.map((c) => (
            <div key={c.name} className="glass rounded-2xl border border-white/10 p-6" style={{ borderColor: `${c.accent}30` }}>
              <h2 className="font-display text-2xl tracking-wide mb-1" style={{ color: c.accent }}>{c.name}</h2>
              <p className="text-ink-muted text-sm mb-4">{c.tagline}</p>
              <ul className="space-y-2">
                {c.facts.map((fact, i) => (
                  <li key={i} className="text-ink text-sm leading-relaxed flex gap-2">
                    <span style={{ color: c.accent }} aria-hidden>▸</span>
                    <span>{fact}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        {/* Latest news */}
        <section>
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-2xl sm:text-3xl tracking-widest text-neon-cyan uppercase">
              {L(loc, 'Karakter Haberleri', 'Noticias de Personajes', 'Charakter-News', 'Character News')}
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
