# GTAViceNews External Content API

Harici AI ajanların (OpenClaw, n8n, custom scripts) GTAViceNews'e otomatik içerik yüklemesi için kullanılan API.

---

## Kimlik Doğrulama

Her istekte `Authorization` header'ı zorunludur:

```
Authorization: Bearer <EXTERNAL_API_KEY>
```

`EXTERNAL_API_KEY` değeri `.env.local` dosyasında tanımlıdır. Yanlış veya eksik key → **401 Unauthorized**.

---

## Endpoint

### `POST /api/external/articles`

Tek istekte 1–10 makale oluşturur. Tüm makaleler aynı `translation_group` UUID'siyle ilişkilendirilir (farklı dillerdeki aynı içerik).

#### Request Headers

| Header | Değer |
|--------|-------|
| `Content-Type` | `application/json` |
| `Authorization` | `Bearer <EXTERNAL_API_KEY>` |

#### Request Body

```json
{
  "articles": [
    {
      "locale": "tr",
      "slug": "gta-6-yeni-haber-2026-05-21",
      "title": "GTA 6 Yeni Haber",
      "summary": "Kısa açıklama, SEO için kullanılır (30-350 karakter).",
      "body_html": "<h2>Başlık</h2><p>İçerik...</p>",
      "category": "news",
      "trust_label": "trusted_source",
      "tags": ["gta-6", "haberler"],
      "cover_url": "https://cdn.ign.com/image.jpg",
      "cover_alt": "GTA 6 ekran görüntüsü",
      "author_name": "GTAViceNews AI",
      "confidence_score": 0.87,
      "source_quality": "high",
      "is_ai_generated": true,
      "published_at": "2026-05-21T10:00:00.000Z",
      "sources": [
        {
          "source_name": "IGN",
          "source_url": "https://ign.com/articles/gta-6-news",
          "source_date": "2026-05-21"
        }
      ]
    },
    {
      "locale": "en",
      "slug": "gta-6-new-news-2026-05-21",
      "title": "GTA 6 New News",
      "summary": "Short description for SEO (30-350 chars).",
      "body_html": "<h2>Heading</h2><p>Content...</p>",
      "category": "news",
      "trust_label": "trusted_source"
    }
  ]
}
```

#### Alan Açıklamaları

| Alan | Zorunlu | Tip | Açıklama |
|------|---------|-----|----------|
| `locale` | ✅ | `"en" \| "tr" \| "es" \| "de"` | İçerik dili |
| `slug` | ✅ | string | URL slug (benzersiz, küçük harf, tire ile ayrılmış) |
| `title` | ✅ | string | Makale başlığı (min 3 karakter) |
| `summary` | ✅ | string | SEO özeti (min 10 karakter) |
| `body_html` | ✅ | string | HTML içerik (min 20 karakter) |
| `category` | ✅ | enum | Aşağıdaki listeden birini seç |
| `trust_label` | ❌ | enum | Varsayılan: `"trusted_source"` |
| `tags` | ❌ | string[] | Etiketler |
| `cover_url` | ❌ | string | Kapak görseli URL |
| `cover_alt` | ❌ | string | Görsel alt text |
| `author_name` | ❌ | string | Varsayılan: `"External AI"` |
| `confidence_score` | ❌ | number (0-1) | AI güven skoru |
| `source_quality` | ❌ | enum | Kaynak kalitesi |
| `is_ai_generated` | ❌ | boolean | Varsayılan: `true` |
| `published_at` | ❌ | ISO 8601 string | Varsayılan: istek zamanı |
| `sources` | ❌ | Source[] | Kaynaklar (article_sources tablosuna yazılır) |

#### Source Nesnesi

| Alan | Zorunlu | Açıklama |
|------|---------|----------|
| `source_name` | ✅ | Kaynak adı (örn: "IGN", "Rockstar Games") |
| `source_url` | ✅ | Tam URL |
| `source_date` | ❌ | YYYY-MM-DD formatında tarih |

#### Kategori Seçenekleri (`category`)

| Değer | Anlamı |
|-------|--------|
| `news` | Genel haberler |
| `leaks` | Sızıntılar |
| `gameplay` | Oynanış |
| `characters` | Karakterler |
| `map` | Harita |
| `release` | Çıkış tarihi / fiyat |
| `other` | Diğer |

#### Trust Label Seçenekleri (`trust_label`)

| Değer | Anlamı |
|-------|--------|
| `official` | Rockstar/Take-Two resmi açıklaması |
| `trusted_source` | IGN, GameSpot gibi büyük basın |
| `rumor` | Doğrulanmamış sızıntı |
| `speculation` | Topluluk spekülasyonu |

#### Source Quality Seçenekleri (`source_quality`)

| Değer | Anlamı |
|-------|--------|
| `high` | Rockstar official / büyük oyun basını |
| `medium` | Bilinen oyun siteleri |
| `low` | Forumlar, sosyal medya |

---

#### Başarılı Response (201)

```json
{
  "success": true,
  "translation_group": "550e8400-e29b-41d4-a716-446655440000",
  "inserted": 4,
  "failed": 0,
  "articles": [
    { "id": "uuid-1", "locale": "tr", "slug": "gta-6-haber-tr" },
    { "id": "uuid-2", "locale": "en", "slug": "gta-6-news-en" },
    { "id": "uuid-3", "locale": "es", "slug": "gta-6-noticias-es" },
    { "id": "uuid-4", "locale": "de", "slug": "gta-6-nachrichten-de" }
  ]
}
```

#### Hata Response'ları

| Durum | Kod | Açıklama |
|-------|-----|----------|
| Eksik/yanlış API key | `401` | Authorization header yanlış |
| Geçersiz JSON | `400` | Body parse edilemedi |
| Boş articles dizisi | `400` | En az 1 makale gerekli |
| 10'dan fazla makale | `400` | Maksimum 10 |
| Validation hatası | `400` | `{ error, details: string[] }` |
| DB hatası | `500` | `{ error, details: string[] }` |

---

## Örnekler

### cURL

```bash
curl -X POST https://gtavicenews.com/api/external/articles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $EXTERNAL_API_KEY" \
  -d '{
    "articles": [
      {
        "locale": "tr",
        "slug": "gta-6-harita-detaylari-2026",
        "title": "GTA 6 Harita Detayları Ortaya Çıktı",
        "summary": "GTA VI nin Leonida haritası hakkında yeni sızıntılar geldi.",
        "body_html": "<h2>Harita Büyüklüğü</h2><p>Yeni sızıntılara göre...</p>",
        "category": "leaks",
        "trust_label": "rumor",
        "confidence_score": 0.65,
        "source_quality": "medium",
        "sources": [
          {
            "source_name": "GTAForums",
            "source_url": "https://gtaforums.com/topic/...",
            "source_date": "2026-05-21"
          }
        ]
      }
    ]
  }'
```

### Python

```python
import httpx
import os

API_KEY = os.environ["EXTERNAL_API_KEY"]
BASE_URL = "https://gtavicenews.com"

def publish_articles(articles: list[dict]) -> dict:
    response = httpx.post(
        f"{BASE_URL}/api/external/articles",
        headers={
            "Authorization": f"Bearer {API_KEY}",
            "Content-Type": "application/json",
        },
        json={"articles": articles},
        timeout=30,
    )
    response.raise_for_status()
    return response.json()

# Örnek kullanım
result = publish_articles([
    {
        "locale": "tr",
        "slug": "gta-6-fiyat-aciklamasi-2026",
        "title": "GTA 6 Fiyatı Açıklandı",
        "summary": "Rockstar Games GTA VI nin fiyatını resmen duyurdu.",
        "body_html": "<p>GTA VI fiyatı <strong>$80</strong> olarak açıklandı.</p>",
        "category": "release",
        "trust_label": "official",
        "confidence_score": 1.0,
        "source_quality": "high",
        "author_name": "GTAViceNews AI",
        "sources": [
            {
                "source_name": "Rockstar Games",
                "source_url": "https://rockstargames.com/newswire/...",
                "source_date": "2026-05-21"
            }
        ]
    },
    # EN, ES, DE versiyonları...
])

print(f"Eklendi: {result['inserted']} makale")
print(f"translation_group: {result['translation_group']}")
```

### JavaScript / Node.js

```javascript
const API_KEY = process.env.EXTERNAL_API_KEY;
const BASE_URL = 'https://gtavicenews.com';

async function publishArticles(articles) {
  const res = await fetch(`${BASE_URL}/api/external/articles`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ articles }),
  });

  if (!res.ok) {
    const err = await res.json();
    throw new Error(`API Error ${res.status}: ${JSON.stringify(err)}`);
  }

  return res.json();
}

// Örnek
const result = await publishArticles([
  {
    locale: 'tr',
    slug: `gta-6-yeni-haber-${Date.now()}`,
    title: 'GTA 6 Yeni Haber',
    summary: 'Kısa özet.',
    body_html: '<p>Makale içeriği.</p>',
    category: 'news',
    trust_label: 'trusted_source',
  },
]);

console.log(result);
```

---

## Slug Oluşturma Önerisi

```python
import re
from datetime import datetime

def make_slug(title: str, locale: str = "tr") -> str:
    slug = title.lower()
    slug = re.sub(r'[çÇ]', 'c', slug)
    slug = re.sub(r'[ğĞ]', 'g', slug)
    slug = re.sub(r'[ıİ]', 'i', slug)
    slug = re.sub(r'[öÖ]', 'o', slug)
    slug = re.sub(r'[şŞ]', 's', slug)
    slug = re.sub(r'[üÜ]', 'u', slug)
    slug = re.sub(r'[^a-z0-9\s-]', '', slug)
    slug = re.sub(r'\s+', '-', slug.strip())
    timestamp = datetime.now().strftime('%Y%m%d%H%M')
    return f"{slug[:60]}-{locale}-{timestamp}"
```

---

## Rate Limiting

Şu an **rate limit uygulanmıyor**. Aşırı kullanım durumunda:
- Günde maksimum 50 makale önerilir
- Aynı slug'ı tekrar göndermeyin (DB unique constraint hatası verir)
- Batch boyutunu 4 (TR+EN+ES+DE) olarak tutun

---

## Test

```bash
# Development server çalışırken:
npx tsx scripts/test-external-api.ts

# Production'a karşı:
TEST_URL=https://gtavicenews.com npx tsx scripts/test-external-api.ts
```

---

## Güvenlik Notları

- `EXTERNAL_API_KEY` asla kaynak koduna veya git'e commit edilmemelidir
- `.env.local` dosyası `.gitignore`'da olmalıdır
- Key'i değiştirmek için `.env.local`'daki değeri güncelleyin ve deployment'ı yeniden başlatın
- İleride IP whitelist veya per-key rate limiting eklenebilir
