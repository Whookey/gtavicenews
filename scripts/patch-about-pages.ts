import fs from 'fs';

/**
 * Injects the copy for the About and Editorial Policy pages into every locale
 * file. Kept as a script rather than inline JSX so all four translations stay
 * side by side and can be diffed against each other.
 */

type Page = Record<string, string | string[]>;

const ABOUT: Record<string, Page> = {
  en: {
    title: 'About GTAViceNews',
    lastUpdated: 'Last updated',
    intro:
      'GTAViceNews is an independent fan publication covering Grand Theft Auto VI and the wider Grand Theft Auto series. We track announcements, analyse trailers frame by frame, separate credible leaks from noise, and give the community a place to argue about all of it.',
    missionTitle: 'What we do',
    missionText:
      'The GTA rumour mill moves fast and most of it is wrong. Our aim is narrower than "post everything": we publish what can be traced to a real source, label how confident we are in it, and say plainly when something is unverified speculation. If a story cannot be sourced, we do not run it.',
    coverageTitle: 'What we cover',
    coverageText: 'Our reporting is organised around a few recurring beats:',
    coverageBullets: [
      'Official Rockstar Games announcements, trailers and press material',
      'Release-date tracking and delay analysis for GTA VI',
      'Credible leaks and industry reporting, always attributed to their original source',
      'Map, character, vehicle and setting analysis drawn from released footage',
      'GTA Online updates and the back catalogue: GTA V, IV, San Andreas, Vice City and III',
      'Community theories, and the evidence for and against them',
    ],
    howTitle: 'How our newsroom works',
    howText:
      'Every story starts from primary material — a Rockstar post, a publisher filing, an interview, a verifiable industry report. We summarise it, link to it, and add context about what it does and does not confirm. Each article carries a verification label so you can see at a glance whether you are reading confirmed news or an unproven rumour. The full method is documented in our Editorial Policy.',
    aiTitle: 'Our use of AI',
    aiText:
      'We use AI tooling to help draft and translate articles from the sources we gather, and to generate the original cover artwork you see on the site. This is not a secret and we think you should know it. Drafts are checked against their sources before publication, low-confidence stories are held for human review rather than published automatically, and no article is published without a verification label. Editorial responsibility sits with us, not the tooling — if something is wrong, that is our mistake to correct.',
    communityTitle: 'The community',
    communityText:
      'A large part of this site is not written by us at all. The forum, the theory board and the polls are where readers do their own analysis, and some of the best frame-by-frame trailer work we have seen came from that board rather than from any newsroom. Accounts are free, and every contribution stays credited to its author.',
    independenceTitle: 'Independence and affiliation',
    independenceText:
      'GTAViceNews is an unofficial fan site. We are not affiliated with, endorsed by, sponsored by, or in any way officially connected to Rockstar Games, Take-Two Interactive, or any of their subsidiaries. Grand Theft Auto and all related marks are trademarks of their respective owners. All game screenshots and trademarked material remain the property of their rights holders and are used for the purpose of news reporting and commentary.',
    contactTitle: 'Contact and corrections',
    contactText:
      'Spotted an error, want to send a tip, or need to raise a rights issue? Use the contact page — corrections are made promptly and noted on the article. We read everything, even when we cannot reply to all of it.',
  },
  tr: {
    title: 'GTAViceNews Hakkında',
    lastUpdated: 'Son güncelleme',
    intro:
      'GTAViceNews, Grand Theft Auto VI ve genel olarak Grand Theft Auto serisini takip eden bağımsız bir hayran yayınıdır. Duyuruları izler, fragmanları kare kare analiz eder, güvenilir sızıntıları gürültüden ayırır ve topluluğa bunları tartışacak bir alan sunarız.',
    missionTitle: 'Ne yapıyoruz',
    missionText:
      'GTA dedikodu değirmeni hızlı döner ve çıkanların çoğu yanlıştır. Amacımız "her şeyi yayınlamak" değil: gerçek bir kaynağa dayandırılabilen şeyleri yayınlar, ne kadar emin olduğumuzu etiketler ve bir şey doğrulanmamış spekülasyonsa bunu açıkça söyleriz. Kaynağı gösterilemeyen haberi yayınlamayız.',
    coverageTitle: 'Neleri kapsıyoruz',
    coverageText: 'Haberciliğimiz birkaç ana başlık etrafında şekilleniyor:',
    coverageBullets: [
      'Resmî Rockstar Games duyuruları, fragmanları ve basın materyalleri',
      'GTA VI için çıkış tarihi takibi ve erteleme analizleri',
      'Güvenilir sızıntılar ve sektör haberleri — her zaman orijinal kaynağına atıfla',
      'Yayınlanan görüntülerden yola çıkan harita, karakter, araç ve mekân analizleri',
      'GTA Online güncellemeleri ve seri arşivi: GTA V, IV, San Andreas, Vice City ve III',
      'Topluluk teorileri ile bunları destekleyen ve çürüten kanıtlar',
    ],
    howTitle: 'Yayın sürecimiz nasıl işliyor',
    howText:
      'Her haber birincil bir materyalden başlar: bir Rockstar paylaşımı, bir yayıncı bildirimi, bir röportaj ya da doğrulanabilir bir sektör raporu. Bunu özetler, bağlantısını verir ve neyi doğrulayıp neyi doğrulamadığına dair bağlam ekleriz. Her makale bir doğrulama etiketi taşır; böylece doğrulanmış bir haber mi yoksa kanıtlanmamış bir söylenti mi okuduğunuzu bir bakışta görürsünüz. Yöntemin tamamı Yayın İlkeleri sayfamızda belgelenmiştir.',
    aiTitle: 'Yapay zekâ kullanımımız',
    aiText:
      'Topladığımız kaynaklardan makale taslakları oluşturmak, bunları çevirmek ve sitede gördüğünüz özgün kapak görsellerini üretmek için yapay zekâ araçlarından yararlanıyoruz. Bunu saklamıyoruz; bilmeniz gerektiğini düşünüyoruz. Taslaklar yayımlanmadan önce kaynaklarıyla karşılaştırılır, güven düzeyi düşük haberler otomatik yayımlanmak yerine insan incelemesine alınır ve hiçbir makale doğrulama etiketi olmadan yayımlanmaz. Editoryal sorumluluk araçlarda değil bizdedir — bir şey yanlışsa düzeltmek bizim işimizdir.',
    communityTitle: 'Topluluk',
    communityText:
      'Bu sitenin büyük bir bölümünü aslında biz yazmıyoruz. Forum, teori panosu ve anketler, okuyucuların kendi analizlerini yaptığı alanlar; gördüğümüz en iyi kare kare fragman incelemelerinin bazıları herhangi bir haber masasından değil o panodan çıktı. Hesap açmak ücretsizdir ve her katkı yazarına atfedilir.',
    independenceTitle: 'Bağımsızlık ve bağlantı beyanı',
    independenceText:
      'GTAViceNews resmî olmayan bir hayran sitesidir. Rockstar Games, Take-Two Interactive veya bunların herhangi bir iştirakiyle bağlantılı değiliz; bu şirketler tarafından desteklenmiyor, sponsor edilmiyor veya resmî olarak onaylanmıyoruz. Grand Theft Auto ve ilgili tüm markalar sahiplerinin tescilli markalarıdır. Tüm oyun görüntüleri ve marka içerikleri hak sahiplerine aittir ve haber verme ile yorum amacıyla kullanılmaktadır.',
    contactTitle: 'İletişim ve düzeltmeler',
    contactText:
      'Bir hata mı fark ettiniz, ihbar mı göndermek istiyorsunuz ya da telif konusunda bir talebiniz mi var? İletişim sayfasını kullanın — düzeltmeler hızla yapılır ve makale üzerinde belirtilir. Hepsine yanıt veremesek de gelen her mesajı okuyoruz.',
  },
  es: {
    title: 'Sobre GTAViceNews',
    lastUpdated: 'Última actualización',
    intro:
      'GTAViceNews es una publicación independiente hecha por fans que cubre Grand Theft Auto VI y el resto de la saga Grand Theft Auto. Seguimos los anuncios, analizamos los tráilers fotograma a fotograma, separamos las filtraciones creíbles del ruido y damos a la comunidad un lugar donde debatirlo todo.',
    missionTitle: 'Qué hacemos',
    missionText:
      'La rumorología sobre GTA va rápido y casi todo lo que circula es falso. Nuestro objetivo no es "publicarlo todo": publicamos lo que puede rastrearse hasta una fuente real, etiquetamos cuánta confianza le damos y decimos claramente cuándo algo es especulación sin verificar. Si una historia no puede citarse, no la publicamos.',
    coverageTitle: 'Qué cubrimos',
    coverageText: 'Nuestra cobertura se organiza en varias secciones habituales:',
    coverageBullets: [
      'Anuncios oficiales, tráilers y material de prensa de Rockstar Games',
      'Seguimiento de la fecha de lanzamiento y análisis de retrasos de GTA VI',
      'Filtraciones creíbles e información del sector, siempre atribuidas a su fuente original',
      'Análisis del mapa, personajes, vehículos y escenarios a partir del metraje publicado',
      'Actualizaciones de GTA Online y el catálogo previo: GTA V, IV, San Andreas, Vice City y III',
      'Teorías de la comunidad y las pruebas a favor y en contra',
    ],
    howTitle: 'Cómo trabajamos',
    howText:
      'Cada historia parte de material primario: una publicación de Rockstar, un documento de la editora, una entrevista o un informe verificable del sector. Lo resumimos, enlazamos a la fuente y añadimos contexto sobre qué confirma y qué no. Cada artículo lleva una etiqueta de verificación para que veas de un vistazo si lees una noticia confirmada o un rumor sin probar. El método completo está documentado en nuestra Política Editorial.',
    aiTitle: 'Nuestro uso de la IA',
    aiText:
      'Usamos herramientas de IA para ayudar a redactar y traducir artículos a partir de las fuentes que reunimos, y para generar las portadas originales que ves en el sitio. No lo ocultamos: creemos que debes saberlo. Los borradores se contrastan con sus fuentes antes de publicarse, las historias con poca confianza se retienen para revisión humana en lugar de publicarse automáticamente, y ningún artículo se publica sin etiqueta de verificación. La responsabilidad editorial es nuestra, no de la herramienta: si algo está mal, nos toca corregirlo.',
    communityTitle: 'La comunidad',
    communityText:
      'Buena parte de este sitio no la escribimos nosotros. El foro, el tablón de teorías y las encuestas son donde los lectores hacen su propio análisis, y algunos de los mejores desgloses de tráiler que hemos visto salieron de ese tablón y no de ninguna redacción. Las cuentas son gratuitas y cada aportación queda acreditada a su autor.',
    independenceTitle: 'Independencia y afiliación',
    independenceText:
      'GTAViceNews es un sitio de fans no oficial. No estamos afiliados, respaldados ni patrocinados por Rockstar Games, Take-Two Interactive ni ninguna de sus filiales, ni conectados oficialmente con ellas. Grand Theft Auto y todas las marcas relacionadas son marcas registradas de sus respectivos propietarios. Las capturas y el material registrado siguen siendo propiedad de sus titulares y se usan con fines informativos y de comentario.',
    contactTitle: 'Contacto y correcciones',
    contactText:
      '¿Has visto un error, quieres enviarnos un dato o necesitas plantear una cuestión de derechos? Usa la página de contacto: las correcciones se hacen con rapidez y se indican en el artículo. Lo leemos todo, aunque no podamos responder a todo.',
  },
  de: {
    title: 'Über GTAViceNews',
    lastUpdated: 'Zuletzt aktualisiert',
    intro:
      'GTAViceNews ist eine unabhängige Fan-Publikation über Grand Theft Auto VI und die gesamte Grand-Theft-Auto-Reihe. Wir verfolgen Ankündigungen, analysieren Trailer Bild für Bild, trennen glaubwürdige Leaks vom Rauschen und geben der Community einen Ort, um darüber zu streiten.',
    missionTitle: 'Was wir tun',
    missionText:
      'Die GTA-Gerüchteküche ist schnell, und das meiste davon ist falsch. Unser Anspruch ist enger als "alles posten": Wir veröffentlichen, was sich auf eine echte Quelle zurückführen lässt, kennzeichnen, wie sicher wir uns sind, und sagen deutlich, wenn etwas unbestätigte Spekulation ist. Was sich nicht belegen lässt, erscheint bei uns nicht.',
    coverageTitle: 'Worüber wir berichten',
    coverageText: 'Unsere Berichterstattung gliedert sich in einige feste Themenfelder:',
    coverageBullets: [
      'Offizielle Ankündigungen, Trailer und Pressematerial von Rockstar Games',
      'Release-Termin-Tracking und Verschiebungsanalysen zu GTA VI',
      'Glaubwürdige Leaks und Branchenberichte — stets mit Verweis auf die Originalquelle',
      'Analysen zu Karte, Charakteren, Fahrzeugen und Schauplätzen anhand veröffentlichten Materials',
      'GTA-Online-Updates und der Backkatalog: GTA V, IV, San Andreas, Vice City und III',
      'Community-Theorien samt den Belegen dafür und dagegen',
    ],
    howTitle: 'Wie unsere Redaktion arbeitet',
    howText:
      'Jede Meldung beginnt mit Primärmaterial — einem Rockstar-Post, einer Publisher-Mitteilung, einem Interview oder einem überprüfbaren Branchenbericht. Wir fassen zusammen, verlinken die Quelle und ordnen ein, was sie belegt und was nicht. Jeder Artikel trägt ein Verifizierungslabel, damit auf einen Blick erkennbar ist, ob es sich um bestätigte Nachrichten oder ein unbelegtes Gerücht handelt. Die vollständige Methode steht in unseren Redaktionellen Richtlinien.',
    aiTitle: 'Unser Einsatz von KI',
    aiText:
      'Wir setzen KI-Werkzeuge ein, um Artikel aus den gesammelten Quellen zu entwerfen und zu übersetzen und um die originalen Titelbilder zu erzeugen, die du auf der Seite siehst. Das verschweigen wir nicht — wir finden, du solltest es wissen. Entwürfe werden vor der Veröffentlichung gegen ihre Quellen geprüft, Meldungen mit geringer Konfidenz gehen zur menschlichen Prüfung statt automatisch online, und kein Artikel erscheint ohne Verifizierungslabel. Die redaktionelle Verantwortung liegt bei uns, nicht beim Werkzeug: Wenn etwas falsch ist, müssen wir es korrigieren.',
    communityTitle: 'Die Community',
    communityText:
      'Einen großen Teil dieser Seite schreiben nicht wir. Forum, Theorie-Board und Umfragen sind der Ort, an dem Leserinnen und Leser ihre eigene Analyse betreiben — einige der besten Bild-für-Bild-Trailerauswertungen, die wir gesehen haben, kamen von dort und nicht aus einer Redaktion. Konten sind kostenlos, und jeder Beitrag bleibt seiner Autorin oder seinem Autor zugeordnet.',
    independenceTitle: 'Unabhängigkeit und Zugehörigkeit',
    independenceText:
      'GTAViceNews ist eine inoffizielle Fanseite. Wir sind weder mit Rockstar Games, Take-Two Interactive noch einer ihrer Tochterfirmen verbunden, werden von ihnen nicht unterstützt oder gesponsert und stehen in keiner offiziellen Beziehung zu ihnen. Grand Theft Auto und alle zugehörigen Marken sind Marken ihrer jeweiligen Inhaber. Alle Spiel-Screenshots und markenrechtlich geschützten Inhalte bleiben Eigentum der Rechteinhaber und werden zum Zweck der Berichterstattung und Kommentierung verwendet.',
    contactTitle: 'Kontakt und Korrekturen',
    contactText:
      'Einen Fehler entdeckt, einen Hinweis für uns oder ein rechtliches Anliegen? Nutze die Kontaktseite — Korrekturen nehmen wir zügig vor und weisen sie im Artikel aus. Wir lesen alles, auch wenn wir nicht auf jede Nachricht antworten können.',
  },
};

const EDITORIAL: Record<string, Page> = {
  en: {
    title: 'Editorial Policy',
    lastUpdated: 'Last updated',
    intro:
      'This page explains how GTAViceNews decides what to publish, how we label reliability, how we use AI tooling, and how we handle mistakes. It is written to be checked against what we actually do — if our output does not match what is described here, tell us.',
    sourcingTitle: 'Sourcing standards',
    sourcingText:
      'No story runs without a traceable source. We prioritise primary material — Rockstar Games newswire posts, Take-Two investor filings and earnings calls, official trailers, and on-record interviews. Second-hand reporting is cited to the outlet that broke it, never laundered into "reports suggest". Where a claim originates with an anonymous leaker, we say so, name the leaker or account, and note their track record. Aggregated posts with no original reporting are not a source and we do not treat them as one.',
    labelsTitle: 'Verification labels',
    labelsText:
      'Every article carries one of four labels, shown on the article itself so its reliability travels with the story:',
    labelsBullets: [
      'Official — confirmed directly by Rockstar Games, Take-Two Interactive, or official channels.',
      'Trusted source — reported by an established outlet or an industry figure with a verifiable track record.',
      'Rumour — circulating with an identifiable origin, but not corroborated. Treat with caution.',
      'Speculation — analysis, prediction or community theory. Not a factual claim about the game.',
    ],
    aiTitle: 'Use of AI and human oversight',
    aiText:
      'We use AI tooling to draft articles from the sources our research step collects, to translate them into English, Turkish, Spanish and German, and to generate original cover artwork. We disclose this rather than hide it. Generated drafts are checked against the sources they cite before publication; when the automated confidence check falls below our threshold, the story is held in a review queue for a human decision instead of going live. AI does not decide what is true — the sourcing and labelling rules above still govern every article, and a story that fails them is not published regardless of how confident the tooling is.',
    imagesTitle: 'Images and artwork',
    imagesText:
      'Cover images on our articles are original AI-generated artwork in the style of the series, not screenshots passed off as leaked material. We do not present generated images as authentic in-game footage, and we do not use fabricated "leaked screenshots" as illustration. Genuine official screenshots and press assets, when used, remain the property of their rights holders and are used for reporting and commentary.',
    correctionsTitle: 'Corrections',
    correctionsText:
      'We get things wrong sometimes, and rumours that looked solid turn out not to be. When a published article is materially incorrect we correct the article itself rather than quietly deleting it, and note what changed. When a rumour we covered is later disproven, we update the story rather than leaving a stale claim indexed. Corrections can be requested through the contact page.',
    adsTitle: 'Advertising and independence',
    adsText:
      'This site is funded by display advertising. Advertisers have no input into what we cover or how we cover it, and no advertiser sees an article before publication. Advertising is visually distinct from editorial content. If we ever publish sponsored or affiliate content, it will be labelled as such in the article itself — not disclosed only here.',
    moderationTitle: 'Community content and moderation',
    moderationText:
      'Forum posts, theories and comments are written by readers and represent their views, not ours. They are not fact-checked by us and are not covered by the verification labels above. We remove content that is illegal, harassing, spam, or that presents fabricated material as genuine leaks. Repeat offenders lose posting access. Reporting tools are available on every post.',
    contactTitle: 'Contact',
    contactText:
      'Editorial questions, corrections, tips and rights enquiries all go through our contact page. We aim to respond to correction requests and rights issues first.',
  },
  tr: {
    title: 'Yayın İlkeleri',
    lastUpdated: 'Son güncelleme',
    intro:
      'Bu sayfa GTAViceNews\'in neyi yayımlayacağına nasıl karar verdiğini, güvenilirliği nasıl etiketlediğini, yapay zekâ araçlarını nasıl kullandığını ve hatalarla nasıl başa çıktığını anlatır. Gerçekte yaptıklarımızla karşılaştırılabilsin diye yazılmıştır — yayınlarımız burada anlatılanla örtüşmüyorsa bize bildirin.',
    sourcingTitle: 'Kaynak kullanma ilkelerimiz',
    sourcingText:
      'İzi sürülebilir bir kaynağı olmayan haber yayımlanmaz. Öncelik birincil materyaldedir: Rockstar Games duyuruları, Take-Two yatırımcı bildirimleri ve finansal sunumları, resmî fragmanlar ve kayıt altına alınmış röportajlar. İkinci elden haberler, haberi ilk veren yayın organına atıfla verilir; asla "iddialara göre" diyerek kaynağı silikleştirilmez. Bir iddia anonim bir sızdırıcıdan geliyorsa bunu açıkça yazar, sızdırıcıyı veya hesabı belirtir ve geçmiş isabet oranına değiniriz. Kendi haberciliği olmayan derleme paylaşımlar kaynak sayılmaz.',
    labelsTitle: 'Doğrulama etiketleri',
    labelsText:
      'Her makale dört etiketten birini taşır ve bu etiket makalenin üzerinde görünür; böylece güvenilirlik bilgisi haberle birlikte yol alır:',
    labelsBullets: [
      'Resmî — doğrudan Rockstar Games, Take-Two Interactive veya resmî kanallarca doğrulanmış.',
      'Güvenilir kaynak — köklü bir yayın organı ya da geçmişi doğrulanabilir bir sektör ismi tarafından aktarılmış.',
      'Söylenti — kaynağı belirlenebilir biçimde dolaşımda, ancak teyit edilmemiş. Temkinli yaklaşın.',
      'Spekülasyon — analiz, tahmin veya topluluk teorisi. Oyun hakkında olgusal bir iddia değildir.',
    ],
    aiTitle: 'Yapay zekâ kullanımı ve insan denetimi',
    aiText:
      'Araştırma adımımızın topladığı kaynaklardan makale taslakları çıkarmak, bunları İngilizce, Türkçe, İspanyolca ve Almancaya çevirmek ve özgün kapak görselleri üretmek için yapay zekâ araçları kullanıyoruz. Bunu gizlemek yerine açıkça beyan ediyoruz. Üretilen taslaklar yayımlanmadan önce atıf verdikleri kaynaklarla karşılaştırılır; otomatik güven kontrolü eşiğimizin altında kalırsa haber yayına girmek yerine insan kararı için inceleme kuyruğunda bekletilir. Neyin doğru olduğuna yapay zekâ karar vermez — yukarıdaki kaynak ve etiketleme kuralları her makale için geçerlidir ve bu kuralları karşılamayan bir haber, araç ne kadar emin olursa olsun yayımlanmaz.',
    imagesTitle: 'Görseller ve kapak çalışmaları',
    imagesText:
      'Makalelerimizdeki kapak görselleri, serinin atmosferine uygun biçimde üretilmiş özgün yapay zekâ çalışmalarıdır; sızdırılmış materyal diye sunulan ekran görüntüleri değildir. Üretilmiş görselleri gerçek oyun içi görüntü gibi göstermeyiz ve uydurma "sızıntı ekran görüntülerini" illüstrasyon olarak kullanmayız. Kullanıldığında gerçek resmî ekran görüntüleri ve basın materyalleri hak sahiplerine ait kalır; haber verme ve yorum amacıyla kullanılır.',
    correctionsTitle: 'Düzeltmeler',
    correctionsText:
      'Zaman zaman hata yaparız ve sağlam görünen söylentiler doğru çıkmaz. Yayımlanmış bir makale esaslı biçimde yanlışsa, sessizce silmek yerine makalenin kendisini düzeltir ve neyin değiştiğini belirtiriz. Haberini yaptığımız bir söylenti sonradan çürütülürse, eskimiş iddiayı dizinde bırakmak yerine haberi güncelleriz. Düzeltme talepleri iletişim sayfasından iletilebilir.',
    adsTitle: 'Reklam ve bağımsızlık',
    adsText:
      'Bu site görüntülü reklamlarla finanse edilmektedir. Reklam verenlerin neyi nasıl haberleştirdiğimize hiçbir müdahalesi yoktur ve hiçbir reklam veren bir makaleyi yayından önce görmez. Reklamlar editoryal içerikten görsel olarak ayrıştırılmıştır. İleride sponsorlu veya ortaklık bağlantılı içerik yayımlarsak, bu yalnızca burada değil makalenin kendisinde de açıkça belirtilecektir.',
    moderationTitle: 'Topluluk içeriği ve moderasyon',
    moderationText:
      'Forum gönderileri, teoriler ve yorumlar okuyucular tarafından yazılır ve bizim değil onların görüşlerini yansıtır. Bunlar tarafımızca doğrulanmaz ve yukarıdaki doğrulama etiketleri kapsamında değildir. Yasa dışı, taciz içeren, spam olan ya da uydurma materyali gerçek sızıntı gibi sunan içerikleri kaldırırız. Tekrarlayan ihlallerde gönderi yetkisi kaldırılır. Her gönderide bildirim araçları mevcuttur.',
    contactTitle: 'İletişim',
    contactText:
      'Editoryal sorular, düzeltmeler, ihbarlar ve telif talepleri iletişim sayfamız üzerinden iletilir. Önceliğimiz düzeltme taleplerine ve hak ihlali bildirimlerine yanıt vermektir.',
  },
  es: {
    title: 'Política Editorial',
    lastUpdated: 'Última actualización',
    intro:
      'Esta página explica cómo decide GTAViceNews qué publicar, cómo etiquetamos la fiabilidad, cómo usamos herramientas de IA y cómo gestionamos los errores. Está escrita para poder contrastarse con lo que hacemos de verdad: si lo que publicamos no coincide con lo descrito aquí, dínoslo.',
    sourcingTitle: 'Criterios de fuentes',
    sourcingText:
      'Ninguna noticia se publica sin una fuente rastreable. Priorizamos el material primario: publicaciones del newswire de Rockstar Games, documentos e informes de resultados de Take-Two, tráilers oficiales y entrevistas registradas. La información de segunda mano se atribuye al medio que la publicó primero, nunca se diluye en un "según se informa". Cuando una afirmación procede de un filtrador anónimo, lo decimos, identificamos al filtrador o la cuenta y señalamos su historial. Las publicaciones agregadoras sin reporteo propio no son una fuente y no las tratamos como tal.',
    labelsTitle: 'Etiquetas de verificación',
    labelsText:
      'Cada artículo lleva una de estas cuatro etiquetas, visible en el propio artículo para que su fiabilidad viaje con la noticia:',
    labelsBullets: [
      'Oficial — confirmado directamente por Rockstar Games, Take-Two Interactive o canales oficiales.',
      'Fuente fiable — publicado por un medio consolidado o una figura del sector con historial verificable.',
      'Rumor — en circulación con un origen identificable, pero sin corroborar. Tómalo con cautela.',
      'Especulación — análisis, predicción o teoría de la comunidad. No es una afirmación factual sobre el juego.',
    ],
    aiTitle: 'Uso de IA y supervisión humana',
    aiText:
      'Usamos herramientas de IA para redactar artículos a partir de las fuentes que reúne nuestra fase de investigación, para traducirlos al inglés, turco, español y alemán, y para generar las portadas originales. Lo declaramos en lugar de ocultarlo. Los borradores generados se contrastan con las fuentes que citan antes de publicarse; cuando la comprobación automática de confianza queda por debajo de nuestro umbral, la noticia se retiene en una cola de revisión para una decisión humana en vez de salir publicada. La IA no decide qué es cierto: las reglas de fuentes y etiquetado anteriores rigen cada artículo, y una noticia que no las cumple no se publica por muy segura que esté la herramienta.',
    imagesTitle: 'Imágenes y arte',
    imagesText:
      'Las portadas de nuestros artículos son obra original generada por IA en el estilo de la saga, no capturas presentadas como material filtrado. No presentamos imágenes generadas como metraje auténtico del juego ni usamos "capturas filtradas" falsas como ilustración. Cuando se usan capturas oficiales o materiales de prensa auténticos, siguen siendo propiedad de sus titulares y se emplean con fines informativos y de comentario.',
    correctionsTitle: 'Correcciones',
    correctionsText:
      'A veces nos equivocamos, y rumores que parecían sólidos no lo eran. Cuando un artículo publicado es materialmente incorrecto corregimos el propio artículo en lugar de borrarlo en silencio, e indicamos qué cambió. Cuando un rumor que cubrimos se desmiente después, actualizamos la noticia en vez de dejar indexada una afirmación caduca. Las correcciones pueden solicitarse desde la página de contacto.',
    adsTitle: 'Publicidad e independencia',
    adsText:
      'Este sitio se financia con publicidad gráfica. Los anunciantes no intervienen en qué cubrimos ni cómo lo cubrimos, y ningún anunciante ve un artículo antes de su publicación. La publicidad se distingue visualmente del contenido editorial. Si alguna vez publicamos contenido patrocinado o de afiliación, se indicará en el propio artículo, no solo aquí.',
    moderationTitle: 'Contenido de la comunidad y moderación',
    moderationText:
      'Los mensajes del foro, las teorías y los comentarios los escriben los lectores y reflejan sus opiniones, no las nuestras. No los verificamos y no están cubiertos por las etiquetas anteriores. Retiramos contenido ilegal, acosador, spam o que presente material inventado como filtraciones auténticas. La reincidencia conlleva la pérdida del acceso a publicar. Hay herramientas de denuncia en cada publicación.',
    contactTitle: 'Contacto',
    contactText:
      'Las consultas editoriales, correcciones, avisos y cuestiones de derechos se gestionan desde nuestra página de contacto. Damos prioridad a las solicitudes de corrección y a los asuntos de derechos.',
  },
  de: {
    title: 'Redaktionelle Richtlinien',
    lastUpdated: 'Zuletzt aktualisiert',
    intro:
      'Diese Seite erklärt, wie GTAViceNews entscheidet, was veröffentlicht wird, wie wir Verlässlichkeit kennzeichnen, wie wir KI-Werkzeuge einsetzen und wie wir mit Fehlern umgehen. Sie ist so geschrieben, dass man sie an unserer tatsächlichen Arbeit messen kann — wenn das Ergebnis nicht zu dem passt, was hier steht, sag uns Bescheid.',
    sourcingTitle: 'Quellenstandards',
    sourcingText:
      'Keine Meldung ohne nachvollziehbare Quelle. Vorrang hat Primärmaterial: Rockstar-Games-Newswire-Beiträge, Investorenmitteilungen und Bilanzkonferenzen von Take-Two, offizielle Trailer und protokollierte Interviews. Berichte aus zweiter Hand werden dem Medium zugeschrieben, das sie zuerst hatte, und nie zu einem vagen "Berichten zufolge" verwischt. Stammt eine Behauptung von einem anonymen Leaker, schreiben wir das, benennen Leaker oder Account und ordnen die bisherige Trefferquote ein. Aggregierende Posts ohne eigene Recherche sind keine Quelle und werden von uns auch nicht als solche behandelt.',
    labelsTitle: 'Verifizierungslabels',
    labelsText:
      'Jeder Artikel trägt eines von vier Labels, sichtbar am Artikel selbst, damit die Verlässlichkeit mit der Meldung mitreist:',
    labelsBullets: [
      'Offiziell — direkt von Rockstar Games, Take-Two Interactive oder offiziellen Kanälen bestätigt.',
      'Vertrauenswürdige Quelle — von einem etablierten Medium oder einer Branchenperson mit überprüfbarer Bilanz berichtet.',
      'Gerücht — mit erkennbarem Ursprung im Umlauf, aber unbestätigt. Mit Vorsicht behandeln.',
      'Spekulation — Analyse, Prognose oder Community-Theorie. Keine Tatsachenbehauptung über das Spiel.',
    ],
    aiTitle: 'KI-Einsatz und menschliche Kontrolle',
    aiText:
      'Wir nutzen KI-Werkzeuge, um aus den in der Recherchephase gesammelten Quellen Artikelentwürfe zu erstellen, sie ins Englische, Türkische, Spanische und Deutsche zu übersetzen und originale Titelbilder zu erzeugen. Wir legen das offen, statt es zu verbergen. Erzeugte Entwürfe werden vor der Veröffentlichung gegen die zitierten Quellen geprüft; liegt die automatische Konfidenzprüfung unter unserem Schwellenwert, wandert die Meldung zur menschlichen Entscheidung in eine Prüfliste, statt online zu gehen. Die KI entscheidet nicht, was wahr ist — die obigen Quellen- und Kennzeichnungsregeln gelten für jeden Artikel, und eine Meldung, die daran scheitert, erscheint nicht, wie sicher das Werkzeug auch sein mag.',
    imagesTitle: 'Bilder und Artwork',
    imagesText:
      'Die Titelbilder unserer Artikel sind originale, KI-erzeugte Illustrationen im Stil der Reihe — keine Screenshots, die als geleaktes Material ausgegeben werden. Wir stellen erzeugte Bilder nicht als echtes Spielmaterial dar und verwenden keine erfundenen "Leak-Screenshots" als Illustration. Werden echte offizielle Screenshots oder Pressematerialien genutzt, bleiben sie Eigentum der Rechteinhaber und dienen der Berichterstattung und Kommentierung.',
    correctionsTitle: 'Korrekturen',
    correctionsText:
      'Wir liegen manchmal falsch, und Gerüchte, die solide wirkten, erweisen sich als haltlos. Ist ein veröffentlichter Artikel wesentlich falsch, korrigieren wir den Artikel selbst, statt ihn stillschweigend zu löschen, und weisen aus, was geändert wurde. Wird ein von uns aufgegriffenes Gerücht später widerlegt, aktualisieren wir die Meldung, statt eine überholte Behauptung indexiert stehen zu lassen. Korrekturen können über die Kontaktseite angefragt werden.',
    adsTitle: 'Werbung und Unabhängigkeit',
    adsText:
      'Diese Seite finanziert sich über Displaywerbung. Werbetreibende haben keinerlei Einfluss darauf, worüber und wie wir berichten, und kein Werbetreibender sieht einen Artikel vor der Veröffentlichung. Werbung ist visuell klar vom redaktionellen Inhalt getrennt. Sollten wir je gesponserte Inhalte oder Affiliate-Inhalte veröffentlichen, wird das im Artikel selbst gekennzeichnet — nicht nur hier.',
    moderationTitle: 'Community-Inhalte und Moderation',
    moderationText:
      'Forenbeiträge, Theorien und Kommentare stammen von Leserinnen und Lesern und geben deren Meinung wieder, nicht unsere. Sie werden von uns nicht auf Richtigkeit geprüft und fallen nicht unter die obigen Verifizierungslabels. Wir entfernen Inhalte, die rechtswidrig sind, belästigen, Spam darstellen oder erfundenes Material als echte Leaks ausgeben. Bei wiederholten Verstößen entziehen wir die Schreibrechte. Meldefunktionen stehen an jedem Beitrag bereit.',
    contactTitle: 'Kontakt',
    contactText:
      'Redaktionelle Fragen, Korrekturen, Hinweise und Rechteanfragen laufen über unsere Kontaktseite. Korrekturwünsche und Rechtefragen beantworten wir vorrangig.',
  },
};

for (const locale of ['en', 'tr', 'es', 'de']) {
  const file = `src/messages/${locale}.json`;
  const json = JSON.parse(fs.readFileSync(file, 'utf-8'));
  json.pages ??= {};
  json.pages.about = ABOUT[locale];
  json.pages.editorial = EDITORIAL[locale];
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + '\n', 'utf-8');
  console.log(`${locale}: about(${Object.keys(ABOUT[locale]).length}) + editorial(${Object.keys(EDITORIAL[locale]).length})`);
}
