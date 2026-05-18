/**
 * Seed rich GTA game guides (TR only for now — AI pipeline will add ES/DE).
 * Usage: npx dotenv -e .env.local -- node scripts/seed-guides.mjs
 */
import { createClient } from '@supabase/supabase-js';

const URL_  = process.env.NEXT_PUBLIC_SUPABASE_URL;
const KEY   = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!URL_ || !KEY) { console.error('Missing env vars'); process.exit(1); }

const sb = createClient(URL_, KEY, { auth: { persistSession: false } });

// Delete existing placeholder guides
await sb.from('guides').delete().like('slug', '%-baslangic-rehberi-%');
await sb.from('guides').delete().like('slug', '%-territories-%');
console.log('🗑  Old placeholder guides removed');

const guides = [

  // ════════════════════════════════════
  // GTA III (2001)
  // ════════════════════════════════════
  {
    locale: 'tr', game_tag: 'gta_iii', difficulty: 'beginner', category: 'story',
    slug: 'gta-3-hikaye-ozeti-claude-speed',
    title: 'GTA III Hikâye Özeti: Claude\'un Liberty City Macerası',
    summary: 'GTA III\'ün karanlık öyküsü, sessiz kahraman Claude ve Liberty City\'nin üç çetesi. Tüm hikâye baştan sona anlatıldı.',
    cover_url: 'https://www.igdb.com/games/grand-theft-auto-iii/cover',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<p>Grand Theft Auto III, 2001 yılında Rockstar Games tarafından yayınlanmış ve serinin 3D dönemini başlatan devrim niteliğindeki bir oyundur. Oyun, Liberty City adlı Miami/New York karışımı bir metropolde geçer.</p>

<h2>Ana Karakter: Claude</h2>
<p>Oyunun protagonisti Claude, seride tek konuşmayan baş karakterdir. Kız arkadaşı Catalina tarafından ihanete uğrayan ve soygun sırasında vurularak tutuklanan Claude, nakliye esnasında yaşanan bir saldırıdan yararlanarak kaçar. Tüm motivasyonu intikam ve hayatta kalmaktır.</p>

<h2>Liberty City'nin Üç Bölgesi</h2>
<ul>
  <li><strong>Portland</strong> — Mafia'nın kontrolündeki limancı mahalle. Oyunun başlangıç noktası. Dar sokaklar, fabrikalar ve liman bölgesiyle karakterize edilir.</li>
  <li><strong>Staunton Island</strong> — Colombians ve Yakuza'nın çatıştığı şehir merkezi. Yüksek binalar, alışveriş merkezleri ve gece kulüpleri.</li>
  <li><strong>Shoreside Vale</strong> — Daha sakin bir banliyö bölgesi. FBI ve Cartel'in karargâhı.</li>
</ul>

<h2>Ana Çeteler</h2>
<ul>
  <li><strong>Leone Ailesi (Mafia)</strong> — Don Salvatore Leone liderliğinde Portland'ı kontrol eden İtalyan mafyası. Claude'un ilk işverenler.</li>
  <li><strong>Cartel</strong> — Catalina ve Miguel'in liderlik ettiği Güney Amerikalı uyuşturucu karteli. Claude'un baş düşmanları.</li>
  <li><strong>Yakuza</strong> — Asya kökenli organized crime örgütü. Kenji Kasen ve Yuka liderliğinde Staunton Island'da faaliyet gösterir.</li>
  <li><strong>Diablos, Purple Nines, Red Jacks</strong> — Portland'daki küçük sokak çeteleri.</li>
</ul>

<h2>Hikâye Dönüm Noktaları</h2>
<ol>
  <li>Claude, Salvatore Leone için çalışmaya başlar ve uyuşturucu taşıma işlerine karışır.</li>
  <li>Salvatore, Claude'u öldürmeye çalışır — Claude ise Leone ailesine ihanet ederek Yakuza saflarına geçer.</li>
  <li>Catalina ile nihaî yüzleşme: Cartel'in gizli üssünde patlama sahnesi.</li>
  <li>Oyunun finali ada kaçışı ile biter; Catalina'nın helikopteri düşürülür.</li>
</ol>

<h2>Önemli Görevler</h2>
<ul>
  <li><strong>Last Requests</strong> — Leone ailesinden kaçış, oyunun ilk büyük dönüm noktası.</li>
  <li><strong>Kingdom Come</strong> — Kenji Kasen'in suikastı; oyunun karanlıklaşmaya başladığı an.</li>
  <li><strong>The Exchange</strong> — Final görevi; Catalina ile yüzleşme.</li>
</ul>

<h2>Oyun Tarzı İpuçları</h2>
<ul>
  <li>Polis yıldızı 3'e ulaştığında hemen araç değiştir veya Pay 'n' Spray'e git.</li>
  <li>Rampage görevlerinde (kırmızı kafatası) kalabalık mahallelerden uzak dur.</li>
  <li>Ambulans görevleri yaparak sağlık barını kalıcı olarak artırabilirsin.</li>
  <li>Taxi görevleriyle erken oyun döneminde para biriktir.</li>
</ul>`,
  },

  {
    locale: 'tr', game_tag: 'gta_iii', difficulty: 'intermediate', category: 'secrets',
    slug: 'gta-3-gizli-mekânlar-ve-easter-eggs',
    title: 'GTA III\'ün Bilinmez Sıfırları ve Easter Egg\'leri',
    summary: 'Liberty City\'de gizli silah depoları, ulaşılamaz binalar, Dodo uçağı sırları ve geliştiricilerin sakladığı easter egg\'ler.',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<h2>Dodo Uçağı Sırrı</h2>
<p>GTA III'te görünürde uçulabilir bir uçak bulunmaz, ancak Callahan Bridge yakınlarındaki hava alanında "Dodo" adlı küçük bir uçak parçalanmış hâlde durur. Sabır ve pratikle bu uçağı Liberty City'nin gökyüzünde uçurmak mümkündür — kanatsız tasarımı nedeniyle son derece zordur.</p>

<h2>Gizli Silah Paketleri (100 Adet)</h2>
<p>Tüm haritaya dağılmış 100 adet gizli paket bulunur. Her 10 pakette bir Portland'daki depoda yeni silah belirir:</p>
<ul>
  <li>10 paket → Kurşun yeleği</li>
  <li>20 paket → Molotof kokteyli</li>
  <li>30 paket → AK-47</li>
  <li>40 paket → Keskin nişancı tüfeği</li>
  <li>50 paket → Rocket launcher</li>
</ul>

<h2>Pedestrian Diyalogları</h2>
<p>Portland Chinatown bölgesindeki kalabalıklar arasında diğer GTA III oyunlarına referans veren diyaloglar gizlenmiş. Yakuza NPC'leri "Fark etmez, bir çözüm buluruz" şeklinde konuşurken mafya mensupları genellikle "Don Salvatore istiyor" gibi sözler eder.</p>

<h2>Ölü Şehir Teorisi</h2>
<p>Oyunun bazı sürümlerinde Staunton Island'da normalde kilitli olan bir binanın içine girilebildiğine dair raporlar var. Bu binanın içinde boş masalar ve muhtemelen erken geliştirme aşamasında kullanılmış texture'lar bulunduğu söyleniyor.</p>

<h2>Yarış Arabaları Gizli Garaj</h2>
<p>Shoreside Vale'de haritanın güneydoğusundaki terk edilmiş depoda, özel renk seçeneklerine sahip Infernus spor arabaları spawn olur. Bunları koruyarak Keep kilidi çözülmez ama biriktirmek mümkün.</p>`,
  },

  // ════════════════════════════════════
  // GTA VICE CITY (2002)
  // ════════════════════════════════════
  {
    locale: 'tr', game_tag: 'vice_city', difficulty: 'beginner', category: 'story',
    slug: 'gta-vice-city-hikaye-tommy-vercetti',
    title: 'GTA Vice City Hikâyesi: Tommy Vercetti\'nin Yükselişi',
    summary: '80\'lerin neon ışıklı Vice City\'sinde Tommy Vercetti\'nin mafyadan bağımsızlığına uzanan yolculuğu, suç imparatorluğu ve hıyanet.',
    cover_url: 'https://upload.wikimedia.org/wikipedia/en/0/06/GTA_Vice_City_box_art.jpg',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<p>Grand Theft Auto: Vice City, 1986 yılındaki Miami'yi konu alan ve serinin en ikonik parçalarından biridir. Scarface ve Miami Vice'den ilham alan atmosferiyle dönemin ruhunu mükemmel biçimde yakalar.</p>

<h2>Tommy Vercetti Kim?</h2>
<p>Tommy Vercetti, Forelli Ailesi adına 15 yıl hapis yatan ve tahliyesinin ardından Vice City'ye gönderilen mafya tetikçisidir. Sonradan Forelli Ailesi'nin onu kurban etmek istediğini öğrenir ve kendi imparatorluğunu kurmak için harekete geçer. Ray Liotta'nın sesi Tommy'e inanılmaz bir karizmatik ağırlık katar.</p>

<h2>Vice City'nin Mahalle Yapısı</h2>
<ul>
  <li><strong>Vice City Beach</strong> — Pastel renkli art deco oteller, plaj şeridi. Oyunun başlangıç adası.</li>
  <li><strong>Vice City Mainland</strong> — İş dünyası, Little Havana, Little Haiti, golf sahası, havaalanı.</li>
  <li><strong>Starfish Island</strong> — Zengin rezidanslar. Sonradan Tommy'nin villası buraya taşınır.</li>
  <li><strong>Prawn Island</strong> — Film stüdyosu. Oyunun en eğlenceli görev dizilerinden biri burada.</li>
</ul>

<h2>Ana Fraksiyonlar</h2>
<ul>
  <li><strong>Forelli Ailesi</strong> — Tommy'nin eski patronları. Sonradan ana antagonist konumuna geçerler.</li>
  <li><strong>Diaz Karteli</strong> — Ricardo Diaz, Vice City'nin uyuşturucu imparatorluğunu elinde tutan Kolombiyalı baron.</li>
  <li><strong>Haitians (Haitan Gang)</strong> — Little Haiti'de hüküm süren çete. Tommy ile ittifak kurulabilir ya da savaşılabilir.</li>
  <li><strong>Cubans (Los Cabrones)</strong> — Little Havana'daki Küba kökenli çete. Haitians ile süregelen rekabetleri var.</li>
  <li><strong>Bikers (Biker Gang)</strong> — Motorcu çetesi. Güvenlik işleri.</li>
</ul>

<h2>Önemli Yan Görevler</h2>
<ul>
  <li><strong>Malibu Club</strong> — Gece kulübü alınarak banka soygununa zemin hazırlanır.</li>
  <li><strong>Film Stüdyosu</strong> — Stallone/Scarface referanslı aksiyon filmi çekimi.</li>
  <li><strong>Helikopter Çalımları</strong> — Vertibird'ü çalmak için gerçek bir hava operasyonu.</li>
  <li><strong>Interiors</strong> — Tommy'nin villa alımıyla birlikte Vercetti Malikanesi üs olarak kullanılmaya başlar.</li>
</ul>

<h2>Mülk Satın Alma Rehberi</h2>
<p>Vice City'de mülk satın almak pasif gelir sağlar ve yeni görevlerin kilidini açar:</p>
<ul>
  <li><strong>Scrapyard</strong> — Araç ezme işi, kolay para kaynağı.</li>
  <li><strong>Kaufman Cabs</strong> — Taksi şirketi, araç yarışı görevi zinciri.</li>
  <li><strong>Cherry Popper Ice Cream</strong> — Görünürde dondurma arabası, aslında uyuşturucu dağıtımı.</li>
  <li><strong>Pole Position Club</strong> — Strip kulübü.</li>
  <li><strong>Malibu Club</strong> — Ana senaryo mülkü, devasa getiri.</li>
  <li><strong>Print Works</strong> — Sahte para basımı — tüm para akışının zirve noktası.</li>
</ul>

<h2>Müzik ve Atmosfer</h2>
<p>Vice City'nin 7 radyo istasyonu (Flash FM, Wave 103, VCPR, vb.) 80'ler kültürünü mükemmel yansıtır. Michael Jackson, Toto, Phil Collins, Ozzy Osbourne ve daha pek çok sanatçının orijinal şarkıları lisanslı olarak yer alır.</p>`,
  },

  {
    locale: 'tr', game_tag: 'vice_city', difficulty: 'intermediate', category: 'vehicles',
    slug: 'gta-vice-city-gizli-araclar-ve-stunts',
    title: 'GTA Vice City: Gizli Araçlar, Özel Lokasyonlar ve Stunt Noktaları',
    summary: 'Vice Beach\'te saklı Infernus lokasyonları, gece sadece spawn olan araçlar ve motorla yapılacak en iyi stuntlar.',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<h2>Nadir Araç Lokasyonları</h2>
<ul>
  <li><strong>Infernus</strong> (süper spor araba) — Starfish Island'daki villalar çevresinde geceleri beliriyor. Gündüz bulmak çok daha zor.</li>
  <li><strong>Sabre Turbo</strong> — Hyman Memorial Stadium'da motor yarışları tamamlandıktan sonra garajda spawn oluyor.</li>
  <li><strong>Rhino Tank</strong> — Fort Baxter Air Base. 6 yıldız istemiyorsan askeri üniforma giymek gerekiyor.</li>
  <li><strong>Maverick Helikopter</strong> — News helicopters olarak şehirde uçuyor, iniş yaparken yakala.</li>
  <li><strong>Sea Sparrow</strong> — 80 gizli paket toplanınca Vercetti Malikanesi'nin havuzunda belirir.</li>
</ul>

<h2>Stunt Jump Noktaları (36 Adet)</h2>
<p>Vice City genelinde 36 stunt jump noktası bulunuyor. En spektaküler birkaçı:</p>
<ul>
  <li><strong>Vice City Beach Rampa</strong> — Plaj şeridindeki barikat rampasından Banshee ile atlamak.</li>
  <li><strong>Prawn Island Köprüsü</strong> — Film stüdyosu yakınındaki köprü rampası, anakara geçişi için harika.</li>
  <li><strong>Little Haiti Çatı</strong> — Motosikletle binalar arası çatı atlayışı.</li>
  <li><strong>Şehir Merkezi İnşaat Alanı</strong> — Yüksek katlı inşaat iskeleti rampası, en yüksek bonus veren atlayış.</li>
</ul>

<h2>Hidden Packages (100 Adet) — Ödüller</h2>
<ul>
  <li>10 paket → Vercetti Malikanesi'nde kurşun yeleği</li>
  <li>30 paket → Chainsaw (bıçkı)</li>
  <li>50 paket → M60 makineli tüfek</li>
  <li>70 paket → Flame Thrower</li>
  <li>100 paket → Tüm silahlar villada spawn oluyor</li>
</ul>

<h2>Pasif Gelir Optimizasyonu</h2>
<p>Tüm işletmeleri satın aldıktan sonra saatte yaklaşık $10,000 kazanılabiliyor. Print Works en yüksek geliri sağlıyor ($8,000/ziyaret). Hafızada en çok yer eden ipucu: Mülkleri toplama turunda sistematik gez, her mülkten geliri biriktirdikten sonra sonraki mülke geç.</p>`,
  },

  // ════════════════════════════════════
  // GTA SAN ANDREAS (2004)
  // ════════════════════════════════════
  {
    locale: 'tr', game_tag: 'san_andreas', difficulty: 'beginner', category: 'story',
    slug: 'gta-san-andreas-hikaye-cj-grove-street',
    title: 'GTA San Andreas: CJ\'nin Hikâyesi ve Grove Street Families',
    summary: 'Los Santos\'tan Las Venturas\'a uzanan CJ\'nin intikam, sadakat ve kimlik arayışı. San Andreas\'ın tüm hikâye özeti.',
    cover_url: 'https://upload.wikimedia.org/wikipedia/en/thumb/8/8f/San_Andreas_Packshot.jpg/220px-San_Andreas_Packshot.jpg',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<p>GTA San Andreas, 2004 yılında Rockstar Games tarafından yayınlanmış ve bugün hâlâ serinin en kapsamlı oyunu olma unvanını korumaktadır. 1992 Los Angeles ayaklanmalarından ilham alan atmosferi, devasa haritası ve derin karakter kadrosuyla eşsizdir.</p>

<h2>Carl "CJ" Johnson</h2>
<p>Beş yıl önce Los Santos'tan ayrılmak zorunda kalan Carl Johnson, annesinin öldürüldüğü haberini alınca geri döner. Yeniden Grove Street Families'e katılan CJ, hem annesinin katilini bulmak hem de çetesini yeniden ayağa kaldırmak için mücadele eder. Oyun boyunca CJ'nin karakter gelişimi, kilo kaybetmesi/alması, fitness durumu, karizma gibi değişkenlerle simüle edilir.</p>

<h2>San Andreas Eyaleti: Üç Şehir</h2>
<ul>
  <li><strong>Los Santos</strong> — Los Angeles ilhamlı, Grove Street, Ballas, Vagos çetelerinin çatışma alanı. Getto mahalleleri, Vinewood Hills, filmler.</li>
  <li><strong>San Fierro</strong> — San Francisco ilhamlı. Dağlık arazi, Triads, Wu Zi Mu, Doherty garajı.</li>
  <li><strong>Las Venturas</strong> — Las Vegas ilhamlı. Casinolar, kumarhane operasyonları, Mafia bağlantıları.</li>
  <li><strong>Kırsal Bölgeler</strong> — Bone County çölü, Badlands, Sierra Nevada dağları.</li>
</ul>

<h2>Ana Çeteler</h2>
<ul>
  <li><strong>Grove Street Families (GSF)</strong> — CJ'nin çetesi. Yeşil renkli. Rakipleri Ballas ve Vagos.</li>
  <li><strong>Ballas</strong> — Mor renkli. Frank Tenpenny ile iş birliği yapıyorlar. Sweet'in en büyük düşmanları.</li>
  <li><strong>Vagos</strong> — Sarı/turuncu renkli. Mexicano kökenli çete, East Los Santos'ta faaliyet.</li>
  <li><strong>Triads</strong> — Çin kökenli organize suç örgütü. San Fierro'da Wu Zi Mu ile bağlantılı.</li>
  <li><strong>Mafia</strong> — Las Venturas'ta faaliyet gösteren organize suç örgütü. Casino operasyonları.</li>
</ul>

<h2>Ana Antagonistler</h2>
<ul>
  <li><strong>Officer Frank Tenpenny</strong> — CRASH (Community Resources Against Street Hoodlums) birimi lideri. Şehrin en yozlaşmış polisi. Samuel L. Jackson seslendiriyor.</li>
  <li><strong>Officer Eddie Pulaski</strong> — Tenpenny'nin ortağı.</li>
  <li><strong>Big Smoke</strong> — Grove Street'in ihanete düşmüş eski üyesi. En büyük twist.</li>
  <li><strong>Ryder</strong> — Ballas ile işbirliği yapan Grove Street üyesi.</li>
</ul>

<h2>Efsanevi Yan Görev Zincirleri</h2>
<ul>
  <li><strong>Lowrider Yarışları</strong> — East Los Santos'ta gerçekleşen lowrider kültürü yarışları.</li>
  <li><strong>Flying School</strong> — Las Venturas hava üssünde uçak eğitimi (zorunlu senaryo görevi).</li>
  <li><strong>Area 51 Soyunu (Black Project)</strong> — ABD askeri üssüne sızma ve jet paketi çalma.</li>
  <li><strong>Casino Soyunları</strong> — Caligula's Palace'ta dev kumarhane soygun operasyonu.</li>
</ul>

<h2>Karakter Geliştirme Sistemi</h2>
<p>San Andreas, GTA serisinde hiçbir oyunda olmayan RPG benzeri bir karakter geliştirme sistemi içerir:</p>
<ul>
  <li><strong>Müzik grupları</strong> — Her silah tipi için ayrı yetenek seviyesi (pistol, shotgun, SMG, heavy vb.)</li>
  <li><strong>Fitness</strong> — Spor salonu egzersizleri kasları geliştirir, aşırı yemek kilo aldırır.</li>
  <li><strong>Yüzme</strong> — Başta yüzme yeteneği yok! Spor salonunda öğrenilmeli.</li>
  <li><strong>Sürüş/Uçuş</strong> — Her araç tipi için ayrı yetenek seviyesi.</li>
</ul>`,
  },

  {
    locale: 'tr', game_tag: 'san_andreas', difficulty: 'advanced', category: 'secrets',
    slug: 'gta-san-andreas-bigfoot-sıfırı-ve-efsanevi-gizemler',
    title: 'San Andreas\'ın Efsanevi Sırları: Bigfoot, Hayalet Tren ve Kayıp Düzlük',
    summary: 'Bigfoot\'u gerçekten görmek mümkün mü? Ghost Car nerede? Back O Beyond\'daki gizemler ve San Andreas mitolojisi.',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<h2>Bigfoot Efsanesi</h2>
<p>San Andreas'ın en ünlü kentsel efsanesi Bigfoot'tur. Flint County ve Back O Beyond bölgesindeki ormanlık alanlarda gece saatlerinde görüldüğü iddia edilir. Orijinal PS2 sürümünde Bigfoot'un oyuna eklenip sonradan kaldırıldığına dair kanıtlar bulunmuş olsa da resmi versiyonlarda doğrulanmış bir spawn noktası yoktur. Ancak San Andreas modlama topluluğu, oyun kodunda silinmiş Bigfoot texture'larına rastlamıştır.</p>

<h2>Ghost Car (Hayalet Araba)</h2>
<p>Tierra Robada bölgesindeki dağlarda, özellikle gece saatlerinde sürücüsüz arabalar hareket ediyor gibi görünebilir. Bu aslında spawn edilmiş ancak yokuşlarda kayarak ilerleyen araçlardan oluşan bir physics olayıdır. Oyunun AI sistemi bazen yolun dışında araçları "hayalet" gibi ilerletir.</p>

<h2>Back O Beyond Ormanı</h2>
<p>Haritanın kuzey batısındaki bu ormanlık bölge, oyunun en izole ve gizemli alanlarından biridir. Ağaç gölgeleri ve sis efektiyle gerçek bir gerilim atmosferi yaratır. Bu bölgede:</p>
<ul>
  <li>Vagonlarda bırakılmış terk edilmiş araçlar</li>
  <li>Hayvan sesleri (koyot, baykuş)</li>
  <li>Gece saatlerinde açıklanamayan ışık efektleri</li>
</ul>

<h2>Hayalet Düzlük (Ghost Country)</h2>
<p>Haritanın sınırları dışına çıkmayı başaran oyuncular "Ghost World" denen boş bir arazi katmanıyla karşılaşır. Normal harita dokuları burada yok olur, sadece gri yüzeyler kalır. Bu bölge teknik olarak hiçbir zaman oynanması amaçlanmamış bir alandır.</p>

<h2>No Country For Old Men: Lil' Probe'Inn</h2>
<p>Area 69 yakınlarındaki Lil' Probe'Inn barında duvarda UFO fotoğrafları ve alien referansları bulunuyor. Bu, Nevada'daki gerçek Area 51'e yapılan bir göndermedir.</p>

<h2>Kayıp Denizaltı</h2>
<p>San Andreas'ın kıyı şeridinde sualtında bir denizaltı hurdasının bulunduğu iddia edilmektedir. Gerçek lokasyonu bugün hâlâ tartışmalıdır; bazı oyuncular Tierra Robada açıklarında bunu gördüklerini bildirmiş, ancak tekrarlanabilir bir spawn noktası doğrulanamamıştır.</p>`,
  },

  // ════════════════════════════════════
  // GTA IV (2008)
  // ════════════════════════════════════
  {
    locale: 'tr', game_tag: 'gta_iv', difficulty: 'beginner', category: 'story',
    slug: 'gta-4-niko-bellic-hikaye-liberty-city',
    title: 'GTA IV: Niko Bellic\'in Liberty City\'de Amerikan Rüyası Arayışı',
    summary: 'Savaştan kaçan Niko Bellic\'in Doğu Avrupa\'dan Amerika\'ya uzanan hikâyesi, kardeşi Roman ve Liberty City\'nin gerçek yüzü.',
    cover_url: 'https://upload.wikimedia.org/wikipedia/en/b/b7/Grand_Theft_Auto_IV_cover_art.jpg',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<p>Grand Theft Auto IV, 2008 yılında çıkış yapan ve serinin en olgun, en sinematik hikâyesine sahip oyunudur. Modern Liberty City'yi (New York metaforunu) ve Niko Bellic'in trajik Amerikan Rüyası arayışını konu alır.</p>

<h2>Niko Bellic</h2>
<p>Eski Yugoslavya'da yaşanan savaşta ağır deneyimler yaşayan Niko Bellic, 10 yıl sürgünde yaşadıktan sonra kuzeni Roman'ın daveti üzerine Liberty City'ye gelir. Roman, Niko'ya "mansion, sports cars, fancy women" vaat etmiş ama gerçekte küçük bir taksi garajı sahibidir. Niko'nun temel motivasyonu hem ayakta kalmak hem de savaşta birliktekileri ele veren hainleri bulmaktır.</p>

<h2>Liberty City: Beş Bölge</h2>
<ul>
  <li><strong>Broker</strong> — Brooklyn eşdeğeri. Roman'ın taksi garajı, Bohan ilçesiyle birleşik yoksul mahalleler.</li>
  <li><strong>Dukes</strong> — Queens eşdeğeri. Orta gelirli mahalleler, büyük mezarlıklar.</li>
  <li><strong>Bohan</strong> — Bronx eşdeğeri. En yoksul bölge, sokak çeteleri.</li>
  <li><strong>Algonquin</strong> — Manhattan eşdeğeri. Gökdelenler, Times Square benzeri Times Square.</li>
  <li><strong>Alderney</strong> — New Jersey eşdeğeri. Banliyö, organize suç merkezleri.</li>
</ul>

<h2>Önemli Karakterler</h2>
<ul>
  <li><strong>Roman Bellic</strong> — Niko'nun hayalperest kuzeni. Oyunun kalp atışı ve komik rahatlatma noktası.</li>
  <li><strong>Little Jacob</strong> — Jamaikalı uyuşturucu satıcısı, en sadık müttefik.</li>
  <li><strong>Dimitri Rascalov</strong> — Niko'yu defalarca ihanete uğratan Rus mafyası üyesi, ana antagonist.</li>
  <li><strong>Mikhail Faustin</strong> — Dengesiz Rus mafyası patronu. Oyunun ilk aktındaki tetikleyici.</li>
  <li><strong>Packie McReary</strong> — İrlanda kökenli suçlu, ikonik banka soygutu ortağı.</li>
  <li><strong>Jimmy Pegorino</strong> — Alderney Mafyası patronu, oyunun son aktındaki kötü adam.</li>
</ul>

<h2>İkili Son Seçeneği</h2>
<p>Oyunun en tartışmalı yönü, son göreve gelindiğinde iki seçenek sunmasıdır:</p>
<ul>
  <li><strong>Deal</strong> — Dimitri ile anlaşma, öngörülemez trajik sonuç.</li>
  <li><strong>Revenge</strong> — Dimitri'den intikam, farklı kayıplarla farklı bir son.</li>
</ul>
<p>Her iki son da Niko için mutlu bitmez; bu oyunun kasıtlı mesajıdır: Amerikan Rüyası bir yalan değil, erişilmez bir ütopya.</p>

<h2>The Ballad of Gay Tony ve The Lost and Damned</h2>
<p>GTA IV'ün iki DLC'si aynı zaman diliminde farklı açılardan anlatır:</p>
<ul>
  <li><strong>The Lost and Damned</strong> — Motosikletçi çete üyesi Johnny Klebitz perspektifi.</li>
  <li><strong>The Ballad of Gay Tony</strong> — Gece kulübü ortağı Luis Lopez perspektifi. Daha eğlenceli ton.</li>
</ul>

<h2>Gerçekçilik Mekanikleri (GTA IV'e Özel)</h2>
<ul>
  <li>Telefon aramaları — Misafirler seni arar, reddetmek ilişkileri etkiler.</li>
  <li>Alkol tüketimi — Çok içmek görüşü bozar, araba kullanmayı zorlaştırır.</li>
  <li>Kıyafet sistemi — Farklı kıyafetler polis reaksiyonunu değiştirir.</li>
  <li>Fizik motoru — Araç çarpışmaları ve yayalar GTA V'e göre çok daha fiziksel.</li>
</ul>`,
  },

  // ════════════════════════════════════
  // GTA V (2013)
  // ════════════════════════════════════
  {
    locale: 'tr', game_tag: 'gta_v', difficulty: 'beginner', category: 'story',
    slug: 'gta-v-hikaye-michael-trevor-franklin-uclu',
    title: 'GTA V Hikâyesi: Michael, Trevor ve Franklin — Üç Hayat, Bir Soygın',
    summary: 'Los Santos\'un üç farklı kesiminden gelen üç karakterin kesişen hikâyeleri, büyük soygunlar ve karşılıklı ihanetler.',
    cover_url: 'https://upload.wikimedia.org/wikipedia/en/a/a5/Grand_Theft_Auto_V.png',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<p>Grand Theft Auto V, 2013 yılında çıkan ve oyun tarihinin en çok satan ürünleri arasına giren bir yapıttır. Üç farklı protagonisti aynı anda oynayabilme mekaniği seriye yeni bir boyut katmıştır.</p>

<h2>Üç Protagonist</h2>
<ul>
  <li><strong>Michael De Santa</strong> — Eski bir soyguncu, ailesiyle beraber Rockford Hills'teki villasında emeklilik hayatı yaşıyor (gibi). Ailesi dağılmış, terapiste gidiyor. En zengin ve en paranoyak karakter.</li>
  <li><strong>Franklin Clinton</strong> — Güney Los Santos'tan genç bir sokak çocuğu. Gerçek fırsatlar arayan, akıllı ve sadakatli. Hikâyenin kalbi.</li>
  <li><strong>Trevor Philips</strong> — Michael'ın eski ortağı ve muhtemelen serinin en akıl almaz karakteri. Sandy Shores'ta yaşıyor, uyuşturucu işi yapıyor, öngörülmez ve kaotik. Oyunun en çarpıcı sahneleri onunla.</li>
</ul>

<h2>Los Santos ve Blaine County</h2>
<ul>
  <li><strong>Los Santos</strong> — Vinewood (Hollywood), Rockford Hills (Beverly Hills), Downtown, South LS (Compton/Watts).</li>
  <li><strong>Blaine County</strong> — Sandy Shores (çöl kasabası), Paleto Bay (kıyı kasabası), Zancudo Nehri.</li>
  <li><strong>Merryweather, FIB, IAA</strong> — Oyun boyunca çatışılan devlet ve özel güvenlik yapıları.</li>
</ul>

<h2>Büyük Soygunlar (Heists)</h2>
<p>GTA V'in bel kemiği olan 5 büyük soygun, her birinde farklı yaklaşım seçenekleriyle sunulur:</p>
<ul>
  <li><strong>Jewel Store Job</strong> — İlk büyük soygun. Stealth ya da aggressive yaklaşım.</li>
  <li><strong>Merryweather Heist</strong> — Denizaltı operasyonu ya da kargo uçağı yaklaşımı.</li>
  <li><strong>Paleto Bay Heist</strong> — Banka soygutu + ordu müdahalesi. Tüm üçünün birlikte oynadığı ilk büyük an.</li>
  <li><strong>Bureau Raid</strong> — Çatıdan iniş ya da tünel sistemi yaklaşımı.</li>
  <li><strong>The Big One (Union Depository)</strong> — Serinin en büyük soygutu. İki farklı yürütme stratejisi.</li>
</ul>

<h2>Üçlü Son Seçeneği</h2>
<ul>
  <li><strong>Son A — Kill Trevor</strong> — Franklin, Trevor'ı öldürür. Michael kurtulur.</li>
  <li><strong>Son B — Kill Michael</strong> — Franklin, Michael'ı öldürür. Trevor kurtulur.</li>
  <li><strong>Son C — Deathwish (Kanon)</strong> — Üçü birlik olur, tüm düşmanlarla hesaplaşılır, herkes hayatta kalır. Oyunun "gerçek" sonu budur.</li>
</ul>

<h2>Karakter Değiştirme Sistemi</h2>
<p>Misyon dışında istediğin zaman üç karakter arasında geçiş yapabilirsin. Geçiş sırasında karakterin kamera onları takip eder — Trevor uçurumdan atlıyor olabilir, Michael havuzda dinleniyor olabilir.</p>

<h2>GTA Online ile Entegrasyon</h2>
<p>GTA V'in çevrimiçi modu, oyunun tek başına hikâyesiyle aynı Los Santos'u paylaşır. Online moda geçiş yaptığında kendi karakterini yaratırsın ve milyarlarca dolarlık bir ekonominin içine giriş yaparsın.</p>`,
  },

  {
    locale: 'tr', game_tag: 'gta_v', difficulty: 'intermediate', category: 'missions',
    slug: 'gta-v-en-iyi-soygun-stratejileri',
    title: 'GTA V Soygun Rehberi: Her Heist İçin En İyi Ekip ve Strateji',
    summary: 'Jewel Store\'dan Union Depository\'ye — GTA V\'deki tüm soygunlar için optimal ekip seçimi, yaklaşım stratejisi ve maksimum para rehberi.',
    status: 'published', published_at: new Date().toISOString(), review_status: 'published',
    body_html: `
<h2>Soygun Temel Mantığı</h2>
<p>GTA V'teki her büyük soygun için iki şey kritik: doğru yaklaşım yöntemi ve doğru ekip üyeleri. Ucuz ekip üyeleri başarısız olabilir ve payını kaybedersin — ama zaten kasaya giren paranın çok altında bir kâr elde edersin. Pahalı ekip daha güvenilirdir.</p>

<h2>Jewel Store Job</h2>
<p><strong>Önerilen Yaklaşım:</strong> Smart (Stealth)</p>
<ul>
  <li>Hacker: Rickie Lukens (ücretsiz, yeterince iyi)</li>
  <li>Gunman: Packie McReary (%12 — önce kurtarılmalı, değer)</li>
  <li>Getaway Driver: Karim Denz (%8)</li>
  <li>Beklenen kâr: ~$4.9 milyon</li>
</ul>
<p><strong>Neden Smart?</strong> Daha uzun mücevher toplama süresi, daha az stres.</p>

<h2>Merryweather Heist</h2>
<p><strong>Önerilen Yaklaşım:</strong> Offshore</p>
<ul>
  <li>Bu soygundan para kazanılmaz (Trevor el koyar), ancak Offshore bazı ekipmanları açar.</li>
  <li>Ekip seçimi bu görevde kritik değil.</li>
</ul>

<h2>Paleto Bay Heist</h2>
<p><strong>Önerilen Yaklaşım:</strong> Tek yaklaşım var</p>
<ul>
  <li>Gunman 1: Chef ya da Packie McReary (%12)</li>
  <li>Gunman 2: Gustavo Mota (%14)</li>
  <li>Bu soygundan elde edilen para sabittir (~$8 milyon total)</li>
</ul>

<h2>Bureau Raid</h2>
<p><strong>Önerilen Yaklaşım:</strong> Rooftop Entry (çatı)</p>
<ul>
  <li>Hacker: Paige Harris (%15) ya da Lester Crest (ücretsiz ama yavaş)</li>
  <li>Driver: Taliana Martinez (%5 — kurtarılmalı, değer)</li>
  <li>Gunman: Norm Richards (%7)</li>
  <li>Uyarı: Norm Richards çatı yaklaşımında ölmez, zemin yaklaşımında ölür.</li>
</ul>

<h2>The Big One (Union Depository)</h2>
<p><strong>Önerilen Yaklaşım:</strong> Obvious (açık saldırı)</p>
<ul>
  <li>Hacker: Paige Harris (%15)</li>
  <li>Gunman 1: Packie McReary (%12)</li>
  <li>Gunman 2: Gustavo Mota (%14)</li>
  <li>Driver 1: Taliana Martinez (%5)</li>
  <li>Driver 2: Karim Denz (%8)</li>
  <li>Beklenen kâr (Franklin payı): ~$35+ milyon</li>
</ul>

<h2>Ekip Üyelerini Nasıl Bulursun?</h2>
<ul>
  <li><strong>Packie McReary</strong> — Strangers &amp; Freaks etkinliğiyle karşılaşmak gerekiyor (Franklin'in Vinewood yolundaki rastlantısal olayı).</li>
  <li><strong>Taliana Martinez</strong> — El Burro Heights'da kaza yapmış arabada yanında ölmek üzere bulunuyor; hastaneye götür.</li>
  <li><strong>Chef</strong> — Trevor'ın hikâyesi ilerledikçe otomatik açılıyor.</li>
  <li><strong>Paige Harris</strong> — Lester'ın rehberliğinde keşfediliyor.</li>
</ul>

<h2>Genel Soygun İpuçları</h2>
<ul>
  <li>Soygundan önce kapsamlı hazırlık görevlerini tamamla — atlamanın cezası sonradan ortaya çıkabilir.</li>
  <li>Son C (Deathwish) oynadıktan sonra parayı 3 karaktere böl; vergi ödemeden sakla.</li>
  <li>Borsa manipülasyonu: Lester görevlerini yap, hisse alımı yap, suikastin ardından sat.</li>
</ul>`,
  },

];

console.log(`\n📝 Inserting ${guides.length} guides...`);

let ok = 0;
for (const g of guides) {
  const { error } = await sb.from('guides').upsert({
    ...g,
    author_name: 'GTAViceNews Redaksiyon',
    review_status: 'published',
    is_ai_generated: false,
    translation_group: null,
  }, { onConflict: 'locale,slug' });

  if (error) {
    console.error(`❌ ${g.slug}: ${error.message}`);
  } else {
    console.log(`   ✅ [${g.game_tag}] ${g.title.slice(0, 55)}`);
    ok++;
  }
}

console.log(`\n🎉 ${ok}/${guides.length} guides inserted!`);
