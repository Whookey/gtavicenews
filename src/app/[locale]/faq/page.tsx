export const revalidate = 1800;

import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { routing } from '@/i18n/routing';
import { SITE_URL, buildFAQSchema, buildBreadcrumbSchema } from '@/lib/seo';
import MiamiPageBanner from '@/components/ui/MiamiPageBanner';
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
    'GTA 6 Sık Sorulan Sorular — Çıkış, Fiyat, Platformlar',
    'GTA 6 Preguntas Frecuentes — Lanzamiento, Precio, Plataformas',
    'GTA 6 Häufig Gestellte Fragen — Release, Preis, Plattformen',
    'GTA 6 FAQ — Release, Price, Platforms Answered',
  );
  const description = L(
    locale,
    'GTA VI hakkında en çok sorulan sorular: çıkış tarihi, fiyat, platformlar, ön sipariş ve daha fazlası — doğrulanmış kaynaklarla.',
    'Las preguntas más frecuentes sobre GTA VI: fecha de lanzamiento, precio, plataformas, reservas y más — con fuentes verificadas.',
    'Die häufigsten Fragen zu GTA VI: Release-Datum, Preis, Plattformen, Vorbestellung und mehr — mit verifizierten Quellen.',
    'The most-asked questions about GTA VI: release date, price, platforms, pre-orders, and more — answered with verified sources.',
  );
  return {
    title,
    description,
    alternates: {
      canonical: `${SITE_URL}/${locale}/faq`,
      languages: Object.fromEntries(routing.locales.map(l => [l, `${SITE_URL}/${l}/faq`])),
    },
    openGraph: { title, description, type: 'website', url: `${SITE_URL}/${locale}/faq` },
    twitter: { card: 'summary_large_image', title, description },
  };
}

export default async function FaqPage({ params }: Props) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as Locale)) notFound();
  const loc = locale as Locale;

  const faqItems = [
    {
      q: L(loc, 'GTA 6 ne zaman çıkıyor?', '¿Cuándo sale GTA 6?', 'Wann erscheint GTA 6?', 'When does GTA 6 come out?'),
      a: L(loc, 'Rockstar Games, 19 Kasım 2026 tarihini resmi olarak doğruladı.', 'Rockstar Games confirmó oficialmente el 19 de noviembre de 2026.', 'Rockstar Games hat offiziell den 19. November 2026 bestätigt.', 'Rockstar Games has officially confirmed November 19, 2026.'),
    },
    {
      q: L(loc, 'GTA 6 kaça satılacak?', '¿Cuánto costará GTA 6?', 'Wie viel wird GTA 6 kosten?', 'How much will GTA 6 cost?'),
      a: L(loc, 'Rockstar henüz resmi bir fiyat açıklamadı. Sektör beklentisi standart AAA fiyatlandırması yönünde, ancak bu doğrulanana kadar spekülasyondur.', 'Rockstar aún no ha anunciado un precio oficial. Se espera un precio estándar AAA, pero sigue siendo especulación hasta su confirmación.', 'Rockstar hat noch keinen offiziellen Preis bekannt gegeben. Ein Standard-AAA-Preis wird erwartet, bleibt aber bis zur Bestätigung Spekulation.', "Rockstar has not announced an official price yet. Standard AAA pricing is expected, but it remains speculation until confirmed."),
    },
    {
      q: L(loc, 'GTA 6 hangi platformlarda çıkacak?', '¿En qué plataformas saldrá GTA 6?', 'Für welche Plattformen erscheint GTA 6?', 'What platforms will GTA 6 release on?'),
      a: L(loc, 'PlayStation 5 ve Xbox Series X|S doğrulandı. PC sürümü bekleniyor ama tarih açıklanmadı.', 'PlayStation 5 y Xbox Series X|S están confirmadas. Se espera una versión de PC, pero sin fecha anunciada.', 'PlayStation 5 und Xbox Series X|S sind bestätigt. Eine PC-Version wird erwartet, aber ohne bekanntes Datum.', 'PlayStation 5 and Xbox Series X|S are confirmed. A PC version is expected but has no announced date.'),
    },
    {
      q: L(loc, 'GTA 6\'da GTA Online devam edecek mi?', '¿GTA Online continuará en GTA 6?', 'Wird GTA Online in GTA 6 fortgesetzt?', 'Will GTA Online continue in GTA 6?'),
      a: L(loc, 'Rockstar, GTA VI\'nın kendi çevrimiçi bileşenine sahip olacağını belirtti; mevcut GTA Online\'ın nasıl devam edeceği hakkında detaylar henüz paylaşılmadı.', 'Rockstar ha indicado que GTA VI tendrá su propio componente en línea; los detalles sobre la continuidad del GTA Online actual aún no se han compartido.', 'Rockstar hat angedeutet, dass GTA VI eine eigene Online-Komponente haben wird; Details zur Fortführung des aktuellen GTA Online wurden noch nicht bekannt gegeben.', "Rockstar has indicated GTA VI will have its own online component; details on how the current GTA Online continues haven't been shared yet."),
    },
    {
      q: L(loc, 'GTA 6 için ön sipariş verebilir miyim?', '¿Puedo reservar GTA 6?', 'Kann ich GTA 6 vorbestellen?', 'Can I pre-order GTA 6?'),
      a: L(loc, 'Henüz hayır. Rockstar resmi ön sipariş bilgisi açıklamadı; bu sayfa duyuru geldiğinde güncellenecek.', 'Todavía no. Rockstar no ha anunciado información oficial de reservas; esta página se actualizará cuando se anuncie.', 'Noch nicht. Rockstar hat keine offiziellen Vorbestellinformationen bekannt gegeben; diese Seite wird bei einer Ankündigung aktualisiert.', "Not yet. Rockstar hasn't announced official pre-order information — this page will be updated when that happens."),
    },
    {
      q: L(loc, 'GTA 6 kaç oynanabilir karakter içeriyor?', '¿Cuántos personajes jugables tiene GTA 6?', 'Wie viele spielbare Charaktere hat GTA 6?', 'How many playable characters does GTA 6 have?'),
      a: L(loc, 'İki ana karakter doğrulandı: Lucia Caminos ve Jason Duval.', 'Se han confirmado dos protagonistas principales: Lucia Caminos y Jason Duval.', 'Zwei Hauptcharaktere sind bestätigt: Lucia Caminos und Jason Duval.', 'Two main characters are confirmed: Lucia Caminos and Jason Duval.'),
    },
    {
      q: L(loc, 'GTA 6 nerede geçiyor?', '¿Dónde se ambienta GTA 6?', 'Wo spielt GTA 6?', 'Where is GTA 6 set?'),
      a: L(loc, 'Kurgusal Leonida eyaletinde, Vice City merkezli olarak geçiyor.', 'Se desarrolla en el estado ficticio de Leonida, centrado en Vice City.', 'Es spielt im fiktiven Bundesstaat Leonida mit Vice City im Zentrum.', 'It takes place in the fictional state of Leonida, centered on Vice City.'),
    },
    {
      q: L(loc, 'GTA 6 tarihi tekrar değişir mi?', '¿Podría cambiar de nuevo la fecha de GTA 6?', 'Könnte sich das Datum von GTA 6 erneut ändern?', 'Could the GTA 6 date change again?'),
      a: L(loc, 'Mümkün — Rockstar geçmişte bir kez erteleme yapmıştı. Bu sayfa ve geri sayım herhangi bir resmi değişiklikte anında güncellenecek.', 'Es posible: Rockstar ya retrasó la fecha una vez. Esta página y la cuenta atrás se actualizarán de inmediato ante cualquier cambio oficial.', 'Möglich — Rockstar hat den Termin bereits einmal verschoben. Diese Seite und der Countdown werden bei jeder offiziellen Änderung sofort aktualisiert.', 'It\'s possible — Rockstar has delayed the date once before. This page and the countdown will be updated immediately if there\'s an official change.'),
    },
  ];

  const breadcrumbSchema = buildBreadcrumbSchema([
    { name: 'GTAViceNews', url: `${SITE_URL}/${loc}` },
    { name: 'FAQ', url: `${SITE_URL}/${loc}/faq` },
  ]);
  const faqSchema = buildFAQSchema(faqItems);

  const relatedHubs = [
    { href: `/${loc}/release-date`, label: L(loc, 'Çıkış Tarihi', 'Fecha de Lanzamiento', 'Release-Datum', 'Release Date'), icon: '📅' },
    { href: `/${loc}/characters`, label: L(loc, 'Karakterler', 'Personajes', 'Charaktere', 'Characters'), icon: '👥' },
    { href: `/${loc}/map`, label: L(loc, 'Harita', 'Mapa', 'Karte', 'Map'), icon: '🗺️' },
  ];

  return (
    <div className="min-h-screen pt-20 pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />

      <MiamiPageBanner
        eyebrow="GTA VI"
        title="FAQ"
        subtitle={L(
          loc,
          'GTA VI hakkında en çok sorulan sorular — doğrulanmış, güncel yanıtlarla.',
          'Las preguntas más frecuentes sobre GTA VI — con respuestas verificadas y actualizadas.',
          'Die häufigsten Fragen zu GTA VI — mit verifizierten, aktuellen Antworten.',
          'The most-asked questions about GTA VI — answered with verified, up-to-date information.',
        )}
        accent="#ffd37a"
        accent2="#5df2ff"
        size="md"
      />

      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8 mt-14 space-y-10">
        <section className="space-y-3">
          {faqItems.map((item, i) => (
            <details key={i} className="glass rounded-xl border border-white/10 p-4 sm:p-5 group">
              <summary className="cursor-pointer font-medium text-ink text-sm sm:text-base list-none flex items-center justify-between gap-3">
                {item.q}
                <span className="text-neon-cyan shrink-0 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <p className="text-ink-muted text-sm mt-3 leading-relaxed">{item.a}</p>
            </details>
          ))}
        </section>

        <section>
          <h2 className="font-display text-xl tracking-widest text-neon-cyan uppercase mb-4">
            {L(loc, 'Daha Fazla Keşfet', 'Explora Más', 'Mehr Entdecken', 'Explore More')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedHubs.map(hub => (
              <a key={hub.href} href={hub.href} className="glass rounded-xl border border-white/10 p-4 text-center hover:border-neon-cyan/40 transition-all">
                <div className="text-2xl mb-2" aria-hidden>{hub.icon}</div>
                <div className="text-sm text-ink font-medium">{hub.label}</div>
              </a>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
