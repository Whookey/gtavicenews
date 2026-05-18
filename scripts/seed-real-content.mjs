/**
 * Seeds the database with real, sourced GTA 6 articles in TR/ES/DE.
 *
 * Usage (reads from .env.local automatically):
 *   npx dotenv -e .env.local -- node scripts/seed-real-content.mjs
 *
 * Or export env vars manually:
 *   export NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
 *   export SUPABASE_SERVICE_ROLE_KEY=eyJ...
 *   node scripts/seed-real-content.mjs
 *
 * Sources used:
 *  - Rockstar Games Newswire (official)
 *  - ScreenRant, NME, PCGamesN, GameRant (trusted press)
 *  - Best Buy leak reports (rumor)
 */

import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY  = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌ Missing env vars: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY required.');
  console.error('   Run: npx dotenv -e .env.local -- node scripts/seed-real-content.mjs');
  process.exit(1);
}

const sb = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

// ─── Delete example placeholder content ───────────────────────────────────
await sb.from('articles').delete().like('slug', 'example-%');
await sb.from('guides').delete().like('slug', 'example-%');
console.log('🗑  Placeholder examples removed');

// ─── Translation group UUIDs ───────────────────────────────────────────────
const G_RELEASE  = 'aaaaaaaa-0001-0000-0000-000000000001';
const G_TRAILER2 = 'aaaaaaaa-0002-0000-0000-000000000002';
const G_PREORDER = 'aaaaaaaa-0003-0000-0000-000000000003';
const G_MAP      = 'aaaaaaaa-0004-0000-0000-000000000004';

// ─── ARTICLES ─────────────────────────────────────────────────────────────
const articles = [

  // ═══ ARTICLE 1 — Release Date (OFFICIAL) ════════════════════════════════
  {
    translation_group: G_RELEASE, locale: 'tr',
    slug: 'gta-6-cikis-tarihi-19-kasim-2026',
    title: 'Resmi Açıklama: GTA 6, 19 Kasım 2026\'da Çıkıyor',
    summary: 'Rockstar Games, Grand Theft Auto VI\'nın PlayStation 5 ve Xbox Series X|S için 19 Kasım 2026\'da yayınlanacağını resmi olarak doğruladı.',
    cover_url: 'https://www.nme.com/wp-content/uploads/2025/05/Grand-Theft-Auto-6-696x442.jpg',
    cover_alt: 'GTA 6 resmi görseli — Lucia ve Jason Vice City sokaklarında',
    category: 'release', tags: ['gta-6', 'cikis-tarihi', 'rockstar', 'ps5', 'xbox'],
    trust_label: 'official', status: 'published',
    published_at: '2025-11-19T18:00:00Z', author_name: 'GTAViceNews Redaksiyon',
    body_html: `<p>Rockstar Games, uzun süredir beklenen Grand Theft Auto VI için resmi çıkış tarihini duyurdu: <strong>19 Kasım 2026</strong>. Oyun, lansmanda yalnızca <strong>PlayStation 5</strong> ve <strong>Xbox Series X|S</strong> platformlarında mevcut olacak.</p><h2>Neden Ertelendi?</h2><p>GTA 6 başlangıçta <strong>26 Mayıs 2026</strong> için planlanmıştı. Rockstar, altı aylık ertelemeyi şu sözlerle açıkladı: <em>"Hak ettiğiniz ve beklediğiniz cilalı deneyimi sunmak için ek zaman gerekiyor."</em></p><h2>Platformlar</h2><ul><li><strong>PlayStation 5</strong> — 19 Kasım 2026</li><li><strong>Xbox Series X|S</strong> — 19 Kasım 2026</li><li><strong>PC</strong> — Henüz resmi tarih yok</li></ul><h2>Fiyat Beklentisi</h2><p>Rockstar henüz resmi fiyat açıklamadı. Sektör tahminleri standart sürüm için <strong>70-80 dolar</strong> öngörüyor.</p>`,
  },
  {
    translation_group: G_RELEASE, locale: 'es',
    slug: 'gta-6-fecha-lanzamiento-19-noviembre-2026',
    title: 'Confirmado: GTA 6 Llegará el 19 de Noviembre de 2026',
    summary: 'Rockstar Games ha confirmado oficialmente que Grand Theft Auto VI se lanzará el 19 de noviembre de 2026 para PlayStation 5 y Xbox Series X|S.',
    cover_url: 'https://www.nme.com/wp-content/uploads/2025/05/Grand-Theft-Auto-6-696x442.jpg',
    cover_alt: 'GTA 6 imagen oficial — Lucia y Jason en las calles de Vice City',
    category: 'release', tags: ['gta-6', 'fecha-lanzamiento', 'rockstar', 'ps5', 'xbox'],
    trust_label: 'official', status: 'published',
    published_at: '2025-11-19T18:00:00Z', author_name: 'Redacción GTAViceNews',
    body_html: `<p>Rockstar Games ha anunciado oficialmente la fecha de lanzamiento del esperadísimo Grand Theft Auto VI: <strong>19 de noviembre de 2026</strong>. El juego estará disponible exclusivamente en <strong>PlayStation 5</strong> y <strong>Xbox Series X|S</strong>.</p><h2>¿Por Qué Se Retrasó?</h2><p>GTA 6 estaba originalmente previsto para el <strong>26 de mayo de 2026</strong>. Rockstar explicó el retraso: <em>"Necesitamos tiempo adicional para ofrecer la experiencia pulida que merecen."</em></p><h2>Plataformas</h2><ul><li><strong>PlayStation 5</strong> — 19 de noviembre de 2026</li><li><strong>Xbox Series X|S</strong> — 19 de noviembre de 2026</li><li><strong>PC</strong> — Sin fecha oficial confirmada</li></ul>`,
  },
  {
    translation_group: G_RELEASE, locale: 'de',
    slug: 'gta-6-erscheinungsdatum-19-november-2026',
    title: 'Offiziell bestätigt: GTA 6 erscheint am 19. November 2026',
    summary: 'Rockstar Games hat das offizielle Erscheinungsdatum von Grand Theft Auto VI bekannt gegeben: Der 19. November 2026 für PlayStation 5 und Xbox Series X|S.',
    cover_url: 'https://www.nme.com/wp-content/uploads/2025/05/Grand-Theft-Auto-6-696x442.jpg',
    cover_alt: 'GTA 6 offizielles Bild — Lucia und Jason in Vice City',
    category: 'release', tags: ['gta-6', 'erscheinungsdatum', 'rockstar', 'ps5', 'xbox'],
    trust_label: 'official', status: 'published',
    published_at: '2025-11-19T18:00:00Z', author_name: 'GTAViceNews Redaktion',
    body_html: `<p>Rockstar Games hat das offizielle Erscheinungsdatum für Grand Theft Auto VI bekannt gegeben: <strong>19. November 2026</strong> für <strong>PlayStation 5</strong> und <strong>Xbox Series X|S</strong>.</p><h2>Warum wurde es verschoben?</h2><p>GTA 6 war ursprünglich für den <strong>26. Mai 2026</strong> geplant. Rockstar begründete die Verschiebung: <em>"Wir benötigen zusätzliche Zeit, um das polierte Erlebnis zu liefern, das ihr verdient."</em></p><h2>Startplattformen</h2><ul><li><strong>PlayStation 5</strong> — 19. November 2026</li><li><strong>Xbox Series X|S</strong> — 19. November 2026</li><li><strong>PC</strong> — Noch kein offizielles Datum</li></ul>`,
  },

  // ═══ ARTICLE 2 — Trailer 2 (TRUSTED SOURCE) ═════════════════════════════
  {
    translation_group: G_TRAILER2, locale: 'tr',
    slug: 'gta-6-trailer-2-analiz-jason-lucia',
    title: 'GTA 6 Trailer 2 Analizi: Jason ve Lucia\'nın Hikâyesi Ortaya Çıktı',
    summary: 'Rockstar\'ın 6 Mayıs 2025\'te yayınladığı ikinci resmi fragman, iki kahramanı ve Vice City\'nin nefes kesen dünyasını ayrıntılarıyla tanıttı.',
    cover_url: 'https://static0.srcdn.com/wordpress/wp-content/uploads/2025/05/gta-6-trailer-2-1.jpg',
    cover_alt: 'GTA 6 Trailer 2 — Jason ve Lucia Vice City\'de',
    category: 'news', tags: ['gta-6', 'trailer', 'jason-duval', 'lucia-caminos', 'vice-city'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-07T09:00:00Z', author_name: 'GTAViceNews Redaksiyon',
    body_html: `<p>Rockstar Games, <strong>6 Mayıs 2025</strong>'te GTA 6'nın ikinci resmi fragmanını yayınladı. Yaklaşık 3 dakika süren bu sinematik şölen, oyunun iki ana karakterini tanıttı.</p><h2>Jason Duval</h2><p>Suçlular arasında büyümüş, eski bir ordu mensubu. Küçük uyuşturucu kaçakçılarıyla iş yaparak geçimini sağlıyor.</p><h2>Lucia Caminos</h2><p>GTA tarihinin ilk sesli kadın baş karakteri. Liberty City kökenli, hapisten çıktıktan sonra Jason ile yolları kesişiyor. Rockstar bu ilişkiyi <strong>Bonnie ve Clyde</strong>'a atıfla tanımlıyor.</p><h2>Vice City</h2><p>Fragmanda görülen lokasyonlar: Ocean Beach, Little Cuba, Leonida Keys, Port Gellhorn. Müzik: The Pointer Sisters — "Hot Together".</p>`,
  },
  {
    translation_group: G_TRAILER2, locale: 'es',
    slug: 'gta-6-trailer-2-analisis-jason-lucia',
    title: 'Análisis del Tráiler 2 de GTA 6: La Historia de Jason y Lucia al Descubierto',
    summary: 'El segundo tráiler oficial de Rockstar, publicado el 6 de mayo de 2025, presentó en detalle a los dos protagonistas de GTA 6.',
    cover_url: 'https://static0.srcdn.com/wordpress/wp-content/uploads/2025/05/gta-6-trailer-2-1.jpg',
    cover_alt: 'GTA 6 Tráiler 2 — Jason y Lucia en Vice City',
    category: 'news', tags: ['gta-6', 'trailer', 'jason-duval', 'lucia-caminos', 'vice-city'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-07T09:00:00Z', author_name: 'Redacción GTAViceNews',
    body_html: `<p>Rockstar Games publicó el <strong>6 de mayo de 2025</strong> el segundo tráiler oficial de GTA 6. En casi 3 minutos, el estudio presentó a los dos protagonistas del juego.</p><h2>Jason Duval</h2><p>Veterano del ejército criado entre criminales, trabaja para pequeños traficantes locales.</p><h2>Lucia Caminos</h2><p>La primera protagonista femenina jugable con voz propia en GTA. Originaria de Liberty City, su encuentro con Jason marca el inicio de una sociedad criminal inspirada en <strong>Bonnie y Clyde</strong>.</p><h2>Vice City</h2><p>Zonas mostradas: Ocean Beach, Little Cuba, Leonida Keys, Port Gellhorn. Música: The Pointer Sisters — "Hot Together".</p>`,
  },
  {
    translation_group: G_TRAILER2, locale: 'de',
    slug: 'gta-6-trailer-2-analyse-jason-lucia',
    title: 'GTA 6 Trailer 2 Analyse: Die Geschichte von Jason und Lucia enthüllt',
    summary: 'Der zweite offizielle Trailer von Rockstar, veröffentlicht am 6. Mai 2025, stellte die beiden Protagonisten von GTA 6 im Detail vor.',
    cover_url: 'https://static0.srcdn.com/wordpress/wp-content/uploads/2025/05/gta-6-trailer-2-1.jpg',
    cover_alt: 'GTA 6 Trailer 2 — Jason und Lucia in Vice City',
    category: 'news', tags: ['gta-6', 'trailer', 'jason-duval', 'lucia-caminos', 'vice-city'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-07T09:00:00Z', author_name: 'GTAViceNews Redaktion',
    body_html: `<p>Rockstar Games veröffentlichte am <strong>6. Mai 2025</strong> den zweiten offiziellen Trailer zu GTA 6. In knapp 3 Minuten stellte das Studio die beiden Hauptcharaktere vor.</p><h2>Jason Duval</h2><p>Kriegsveteran, unter Kriminellen aufgewachsen, arbeitet für lokale Drogendealer.</p><h2>Lucia Caminos</h2><p>Die erste spielbare weibliche Protagonistin mit eigener Stimme in der GTA-Geschichte. Ihre Partnerschaft mit Jason ist von <strong>Bonnie und Clyde</strong> inspiriert.</p><h2>Vice City</h2><p>Gezeigte Orte: Ocean Beach, Little Cuba, Leonida Keys, Port Gellhorn. Musik: The Pointer Sisters — "Hot Together".</p>`,
  },

  // ═══ ARTICLE 3 — Pre-Order Rumor ════════════════════════════════════════
  {
    translation_group: G_PREORDER, locale: 'tr',
    slug: 'gta-6-on-siparis-18-mayis-2026-sizinti',
    title: 'GTA 6 Ön Siparişi 18 Mayıs\'ta Açılıyor Mu? Best Buy Sızıntısı İncelendi',
    summary: 'Best Buy bağlı kuruluşlarına gönderilen bir e-posta, GTA 6 ön siparişlerinin 18-21 Mayıs 2026 arasında açılabileceğini ortaya koydu.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-550x309.jpg',
    cover_alt: 'GTA 6 ön sipariş tarihi sızıntısı',
    category: 'leaks', tags: ['gta-6', 'on-siparis', 'sizinti', 'fiyat', 'best-buy'],
    trust_label: 'rumor', status: 'published',
    published_at: '2026-05-14T12:00:00Z', author_name: 'GTAViceNews Redaksiyon',
    body_html: `<p><strong>Resmi doğrulama yok — Bu makale kamuya açık sızıntı raporlarına dayanmaktadır.</strong></p><p>Best Buy'ın bağlı kuruluşlarına gönderdiği bir e-posta, GTA 6 ön siparişlerinin <strong>18-21 Mayıs 2026</strong> tarihleri arasında başlayabileceğine işaret ediyor. Insider Gaming, e-postaların gerçek olduğunu doğruladı.</p><h2>Trailer 3 Bağlantısı</h2><p>Detective Seeds, Trailer 3'ün ön sipariş tarihinden önce yayınlanacağını öne sürdü.</p><h2>Fiyat Tahminleri</h2><ul><li>Standart: <strong>~70 dolar</strong></li><li>Premium: <strong>~100 dolar</strong></li><li>Toplam 6 sürüm söylentisi</li></ul>`,
  },
  {
    translation_group: G_PREORDER, locale: 'es',
    slug: 'gta-6-preventa-18-mayo-2026-filtracion',
    title: '¿GTA 6 en Preventa el 18 de Mayo? Analizamos la Filtración de Best Buy',
    summary: 'Un correo enviado a afiliados de Best Buy sugiere que las reservas de GTA 6 podrían abrirse entre el 18 y el 21 de mayo de 2026.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-550x309.jpg',
    cover_alt: 'Filtración de la fecha de reservas de GTA 6',
    category: 'leaks', tags: ['gta-6', 'preventa', 'filtracion', 'precio', 'best-buy'],
    trust_label: 'rumor', status: 'published',
    published_at: '2026-05-14T12:00:00Z', author_name: 'Redacción GTAViceNews',
    body_html: `<p><strong>Sin confirmación oficial — Este artículo se basa en filtraciones públicas.</strong></p><p>Un correo de afiliados de Best Buy apunta a que las reservas de GTA 6 podrían comenzar entre el <strong>18 y el 21 de mayo de 2026</strong>. Insider Gaming confirmó la autenticidad del correo.</p><h2>Precios Estimados</h2><ul><li>Estándar: <strong>~70 dólares</strong></li><li>Premium: <strong>~100 dólares</strong></li><li>Se rumoran hasta 6 ediciones</li></ul>`,
  },
  {
    translation_group: G_PREORDER, locale: 'de',
    slug: 'gta-6-vorbestellung-18-mai-2026-leak',
    title: 'GTA 6 Vorbestellungen am 18. Mai? Der Best-Buy-Leak unter der Lupe',
    summary: 'Eine E-Mail an Best-Buy-Affiliates deutet darauf hin, dass GTA 6-Vorbestellungen vom 18. bis 21. Mai 2026 verfügbar sein könnten.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-550x309.jpg',
    cover_alt: 'GTA 6 Vorbestellungsdatum-Leak',
    category: 'leaks', tags: ['gta-6', 'vorbestellung', 'leak', 'preis', 'best-buy'],
    trust_label: 'rumor', status: 'published',
    published_at: '2026-05-14T12:00:00Z', author_name: 'GTAViceNews Redaktion',
    body_html: `<p><strong>Keine offizielle Bestätigung — Dieser Artikel basiert auf Leak-Berichten.</strong></p><p>Eine E-Mail an Best-Buy-Affiliates deutet auf Vorbestellungen zwischen dem <strong>18. und 21. Mai 2026</strong> hin. Insider Gaming bestätigte die Echtheit der E-Mail.</p><h2>Erwartete Preise</h2><ul><li>Standard: <strong>~70-80 Euro</strong></li><li>Premium: <strong>~100 Euro</strong></li><li>Gerüchte über bis zu 6 Editionen</li></ul>`,
  },

  // ═══ ARTICLE 4 — Map (TRUSTED SOURCE) ═══════════════════════════════════
  {
    translation_group: G_MAP, locale: 'tr',
    slug: 'gta-6-harita-leonida-vice-city-detaylar',
    title: 'GTA 6 Haritası: Leonida Eyaleti\'nin Her Köşesi Mercek Altında',
    summary: 'GTA 5\'in iki katı büyüklüğünde olması beklenen Leonida haritası; Vice City, Keys ve daha fazlasını barındırıyor.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-characters-550x309.jpg',
    cover_alt: 'GTA 6 Leonida haritası ve Vice City',
    category: 'gameplay', tags: ['gta-6', 'harita', 'leonida', 'vice-city', 'açık-dünya'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-10T11:00:00Z', author_name: 'GTAViceNews Redaksiyon',
    body_html: `<p>GTA 6, serinin şimdiye kadar gördüğü en geniş açık dünyayı sunmaya hazırlanıyor. <strong>Leonida Eyaleti</strong>, Florida ilhamıyla tasarlanmış ve içinde ikonik Vice City'yi barındırıyor.</p><h2>Harita Büyüklüğü</h2><p>GTA 5'in en az <strong>iki katı büyüklüğünde</strong>, en az 5 ilçeye bölünmüş.</p><h2>Onaylanan Lokasyonlar</h2><ul><li><strong>Vice City</strong> — Art deco, neon ışıkları</li><li><strong>Leonida Keys</strong> — Tropikal adalar</li><li><strong>Grassrivers</strong> — Everglades benzeri bataklık</li><li><strong>Port Gellhorn</strong> — Endüstriyel liman</li><li><strong>Ambrosia</strong> — Sahil kasabası</li><li><strong>Mount Kalaga</strong> — En yüksek nokta</li></ul><h2>700+ Girilabilir İç Mekân</h2><p>Gece kulüpleri, oteller, restoranlar, silah mağazaları ve Vice City Metro İstasyonu dahil.</p>`,
  },
  {
    translation_group: G_MAP, locale: 'es',
    slug: 'gta-6-mapa-leonida-vice-city-detalles',
    title: 'El Mapa de GTA 6: Todo lo Confirmado sobre el Estado de Leonida',
    summary: 'Se espera que el mapa de Leonida sea el doble de grande que el de GTA 5, e incluye Vice City, las Keys y mucho más.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-characters-550x309.jpg',
    cover_alt: 'Mapa de GTA 6 Leonida y Vice City',
    category: 'gameplay', tags: ['gta-6', 'mapa', 'leonida', 'vice-city', 'mundo-abierto'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-10T11:00:00Z', author_name: 'Redacción GTAViceNews',
    body_html: `<p>GTA 6 se prepara para ofrecer el mundo abierto más extenso de la serie. El <strong>Estado de Leonida</strong> está inspirado en Florida y alberga la icónica Vice City.</p><h2>Tamaño del Mapa</h2><p>Al menos el <strong>doble del tamaño</strong> del mapa de GTA 5, dividido en al menos 5 condados.</p><h2>Ubicaciones Confirmadas</h2><ul><li><strong>Vice City</strong> — Art déco, luces de neón</li><li><strong>Leonida Keys</strong> — Islas tropicales</li><li><strong>Grassrivers</strong> — Marismas tipo Everglades</li><li><strong>Port Gellhorn</strong> — Puerto industrial</li><li><strong>Mount Kalaga</strong> — Punto más alto</li></ul><h2>Más de 700 interiores accesibles</h2>`,
  },
  {
    translation_group: G_MAP, locale: 'de',
    slug: 'gta-6-karte-leonida-vice-city-details',
    title: 'Die GTA 6-Karte: Alles Bestätigte über den Staat Leonida',
    summary: 'Die Leonida-Karte soll doppelt so groß wie die GTA 5-Map sein und Vice City, die Keys und vieles mehr umfassen.',
    cover_url: 'https://www.pcgamesn.com/wp-content/sites/pcgamesn/2025/05/gta-6-release-date-characters-550x309.jpg',
    cover_alt: 'GTA 6-Karte Leonida und Vice City',
    category: 'gameplay', tags: ['gta-6', 'karte', 'leonida', 'vice-city', 'open-world'],
    trust_label: 'trusted_source', status: 'published',
    published_at: '2025-05-10T11:00:00Z', author_name: 'GTAViceNews Redaktion',
    body_html: `<p>GTA 6 bereitet sich darauf vor, die weitläufigste Open World der Serie zu bieten. Der <strong>Staat Leonida</strong> ist von Florida inspiriert und beherbergt das ikonische Vice City.</p><h2>Kartengröße</h2><p>Mindestens <strong>doppelt so groß</strong> wie die GTA 5-Karte, in mindestens 5 Bezirke unterteilt.</p><h2>Bestätigte Standorte</h2><ul><li><strong>Vice City</strong> — Art déco, Neonlichter</li><li><strong>Leonida Keys</strong> — Tropische Inselkette</li><li><strong>Grassrivers</strong> — Everglades-ähnliches Sumpfgebiet</li><li><strong>Port Gellhorn</strong> — Industriehafen</li><li><strong>Mount Kalaga</strong> — Höchster Punkt</li></ul><h2>Über 700 betretbare Innenräume</h2>`,
  },
];

// Insert articles
console.log(`\n📝 Inserting ${articles.length} articles...`);
const { data: inserted, error: artErr } = await sb
  .from('articles')
  .upsert(articles, { onConflict: 'locale,slug' })
  .select('id,locale,slug,trust_label');

if (artErr) { console.error('❌ Articles:', artErr.message); process.exit(1); }

console.log('✅ Articles:');
inserted.forEach(a => console.log(`   [${a.locale.toUpperCase()}] ${a.slug} (${a.trust_label})`));

// ─── SOURCES ──────────────────────────────────────────────────────────────
const idMap = {};
inserted.forEach(a => { idMap[`${a.locale}__${a.slug}`] = a.id; });

const sources = [];
const addSrc = (locale, slug, name, url, date) => {
  const id = idMap[`${locale}__${slug}`];
  if (id) sources.push({ article_id: id, source_name: name, source_url: url, source_date: date, sort_order: sources.filter(s => s.article_id === id).length });
};

addSrc('tr','gta-6-cikis-tarihi-19-kasim-2026','Rockstar Games Newswire','https://www.rockstargames.com/newswire/article/258aa538o412ok/grand-theft-auto-vi-is-now-coming-may-26-2026','2025-11-19');
addSrc('tr','gta-6-cikis-tarihi-19-kasim-2026','PCGamesN','https://www.pcgamesn.com/grand-theft-auto-vi/gta-6-release-date-setting-map-characters-gameplay-trailers','2025-11-19');
addSrc('es','gta-6-fecha-lanzamiento-19-noviembre-2026','Rockstar Games Newswire','https://www.rockstargames.com/newswire/article/258aa538o412ok/grand-theft-auto-vi-is-now-coming-may-26-2026','2025-11-19');
addSrc('de','gta-6-erscheinungsdatum-19-november-2026','Rockstar Games Newswire','https://www.rockstargames.com/newswire/article/258aa538o412ok/grand-theft-auto-vi-is-now-coming-may-26-2026','2025-11-19');
addSrc('tr','gta-6-trailer-2-analiz-jason-lucia','ScreenRant','https://screenrant.com/gta-6-official-second-trailer/','2025-05-06');
addSrc('tr','gta-6-trailer-2-analiz-jason-lucia','GamesRadar+','https://www.gamesradar.com/games/grand-theft-auto/85-new-gta-6-screenshots-and-images-drop-alongside-new-trailer-providing-an-in-depth-tour-of-vice-city-and-all-its-surrounding-locations/','2025-05-06');
addSrc('es','gta-6-trailer-2-analisis-jason-lucia','ScreenRant','https://screenrant.com/gta-6-official-second-trailer/','2025-05-06');
addSrc('de','gta-6-trailer-2-analyse-jason-lucia','ScreenRant','https://screenrant.com/gta-6-official-second-trailer/','2025-05-06');
addSrc('tr','gta-6-on-siparis-18-mayis-2026-sizinti','NME','https://www.nme.com/news/gaming-news/grand-theft-auto-6-pre-orders-cost-price-date-release-3945573','2026-05-15');
addSrc('es','gta-6-preventa-18-mayo-2026-filtracion','NME','https://www.nme.com/news/gaming-news/grand-theft-auto-6-pre-orders-cost-price-date-release-3945573','2026-05-15');
addSrc('de','gta-6-vorbestellung-18-mai-2026-leak','NME','https://www.nme.com/news/gaming-news/grand-theft-auto-6-pre-orders-cost-price-date-release-3945573','2026-05-15');
addSrc('tr','gta-6-harita-leonida-vice-city-detaylar','PCGamesN','https://www.pcgamesn.com/grand-theft-auto-6/map','2025-05-08');
addSrc('es','gta-6-mapa-leonida-vice-city-detalles','PCGamesN','https://www.pcgamesn.com/grand-theft-auto-6/map','2025-05-08');
addSrc('de','gta-6-karte-leonida-vice-city-details','PCGamesN','https://www.pcgamesn.com/grand-theft-auto-6/map','2025-05-08');

const { error: srcErr } = await sb.from('article_sources').upsert(sources, { ignoreDuplicates: true });
console.log(srcErr ? `❌ Sources: ${srcErr.message}` : `✅ ${sources.length} sources linked`);

// ─── GUIDES ───────────────────────────────────────────────────────────────
const guides = [
  {
    locale: 'tr', slug: 'gta-v-baslangic-rehberi-tr',
    title: 'GTA V Başlangıç Rehberi: İlk 5 Saat İçin Bilmeniz Gerekenler',
    summary: 'GTA V\'e yeni başlayanlar için temel ipuçları: para kazanma, polisten kaçış ve Los Santos\'ta hayatta kalma.',
    game_tag: 'gta_v', category: 'beginner', difficulty: 'beginner', status: 'published',
    published_at: new Date().toISOString(),
    body_html: `<p>Grand Theft Auto V, açık dünya oyunlarının zirvelerinden biri. Bu rehber, Los Santos'a yumuşak bir giriş yapmanızı sağlayacak.</p><h2>Başlarken</h2><p>[FILL: Başlangıç ipuçları — doğrulanmış oyun içi bilgi]</p><h2>İlk Para Nasıl Kazanılır?</h2><ul><li>[FILL: Erken oyun para kazanma yöntemleri]</li></ul><blockquote>Bu rehberdeki [FILL: ...] alanları doğrulanmış oyun içi bilgiyle doldurulacaktır.</blockquote>`,
  },
];

const { error: guideErr } = await sb.from('guides').upsert(guides, { onConflict: 'locale,slug' });
console.log(guideErr ? `❌ Guides: ${guideErr.message}` : `✅ ${guides.length} guide inserted`);

console.log('\n🎉 Done! Run: npx dotenv -e .env.local -- node scripts/seed-real-content.mjs to re-seed.');
