# Article Writer Skill

## Amaç
Araştırma sonucunu 4 dilde (TR/EN/DE/ES) SEO odaklı makaleye dönüştür.

## Input
```json
{
  "topic": "Konu başlığı",
  "locale": "tr|en|de|es",
  "content_type": "news|guide|comparison|buying_guide|analysis",
  "target_keyword": "hedef anahtar kelime",
  "game_key": "gta6|gta_online|gta5|gta4|gta_sa|gta_vc|gta3|gta_series",
  "source_urls": ["https://..."]
}
```

## Output Format (JSON)
```json
{
  "locale": "tr",
  "slug": "keyword-bazli-slug-{{ timestamp_hex }}",
  "title": "50-60 karakter başlık",
  "summary": "150-200 karakter meta özet",
  "body_html": "Tam makale HTML olarak",
  "category": "news|leaks|gameplay|characters|map|release|other",
  "trust_label": "official|trusted_source|rumor|speculation",
  "cover_url": "varsa direkt görsel URL (.jpg/.png/.webp)",
  "cover_alt": "Görsel açıklaması",
  "author_name": "GTAViceNews Editorial",
  "confidence_score": 0.85,
  "source_quality": "high|medium|low",
  "is_ai_generated": true,
  "game_key": "gta6",
  "tags": ["gta-6", "keyword"],
  "sources": [
    {
      "source_name": "IGN",
      "source_url": "https://ign.com/...",
      "source_date": "2026-05-21"
    }
  ],
  "quality_score": 85,
  "target_keyword": "hedef kelime",
  "internal_link_suggestion": "/tr/haberler/ilgili-makale"
}
```

## HTML Yapısı

```html
<!-- Snippet paragraph — Google için -->
<p><strong>{{ keyword }}</strong> hakkında kısa, direkt cevap. En önemli bilgi burada.</p>

<h2>{{ Keyword İçeren Alt Başlık }}</h2>
<p>Detaylı açıklama...</p>

<h2>İkinci Konu Başlığı</h2>
<p>...</p>
<ul>
  <li>Madde 1</li>
  <li>Madde 2</li>
</ul>

<!-- Opsiyonel: karşılaştırma/rehber için -->
<h2>Sistem Gereksinimleri / Karşılaştırma</h2>
<table>...</table>

<!-- Her makalede FAQ zorunlu -->
<h2>Sık Sorulan Sorular</h2>
<h3>{{ keyword }} ne zaman çıkıyor?</h3>
<p>Cevap...</p>
<h3>İkinci soru?</h3>
<p>Cevap...</p>
```

## Kalite Kontrol Rubriği (+puan)
| Kriter | Puan |
|--------|------|
| Başlık 50-60 karakter | +20 |
| İlk 100 kelimede keyword | +20 |
| Meta description 150-160 karakter (summary) | +15 |
| En az 1 gerçek kaynak | +20 |
| En az 400 kelime | +15 |
| FAQ bölümü var | +10 |
| **Toplam** | **100** |

**70 altı → Yayınlama**

## Dil Tonları
**TR:** Samimi, "GTA meraklıları", TL cinsinden fiyat, gaming jargonu doğal
**EN:** IGN/Eurogamer stili — analitik, profesyonel, hedge etme ("reportedly")
**DE:** Teknik detay, PEGI yaş bilgisi, "du" hitap, resmi tone
**ES:** Hızlı tempo, LatAm okuyucu öncelikli, hem MXN hem EUR fiyat

## Slug Üretim Kuralı
```
{keyword-slug}-{locale}-{unix_timestamp_base36}
Örnek: gta-6-cikis-tarihi-tr-1abc23
```

## Kategori Seçim Rehberi
- `news` — Son dakika, duyurular
- `leaks` — Sızıntılar, insider bilgi
- `gameplay` — Oyun mekaniği, özellikler
- `characters` — Karakter bilgileri
- `map` — Harita, lokasyon bilgileri
- `release` — Çıkış tarihi, fiyat, satın alma
- `other` — Diğer
