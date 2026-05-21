# Publisher Skill

## Amaç
Yazılan makaleleri GTAViceNews External API'ye yükle.

## Input
```json
{
  "articles": [
    { "locale": "tr", "...": "article data" },
    { "locale": "en", "...": "article data" },
    { "locale": "de", "...": "article data" },
    { "locale": "es", "...": "article data" }
  ]
}
```

## Pre-publish Kontrol
1. Her makalenin `quality_score` ≥ 70 mi? → Hayırsa atla ve raporla
2. Her makalede en az 1 `sources` kaydı var mı?
3. `slug` unique mi? (Aynı slug daha önce gönderildi mi?)
4. `body_html` min 100 karakter mi?
5. `locale` geçerli mi? (tr|en|de|es)

## API İsteği
```http
POST https://gtavicenews.com/api/external/articles
Authorization: Bearer {{ env.EXTERNAL_API_KEY }}
Content-Type: application/json

{
  "articles": [
    { tr_article },
    { en_article },
    { de_article },
    { es_article }
  ]
}
```

## Başarılı Yanıt (201)
```json
{
  "success": true,
  "translation_group": "uuid",
  "inserted": 4,
  "articles": [
    { "id": "uuid", "locale": "tr", "slug": "..." }
  ]
}
```

## Hata Yönetimi
| Durum | Aksiyon |
|-------|---------|
| 401 Unauthorized | EXTERNAL_API_KEY'i kontrol et |
| 400 Validation | Hata mesajını oku, ilgili alanı düzelt |
| 500 DB Error | 2 dk bekle, tekrar dene |
| Network Error | 30s bekle, 3 deneme |
| Tüm denemeler başarısız | Draft olarak kaydet, raporla |

## Retry Mantığı
```
Attempt 1 → Başarısız → 30s bekle
Attempt 2 → Başarısız → 60s bekle
Attempt 3 → Başarısız → Draft kaydet + Alert
```

## Output (Publish Sonucu)
```json
{
  "published": true,
  "translation_group": "uuid",
  "article_ids": {
    "tr": "uuid",
    "en": "uuid",
    "de": "uuid",
    "es": "uuid"
  },
  "quality_scores": {
    "tr": 85,
    "en": 90,
    "de": 78,
    "es": 82
  },
  "skipped": [],
  "errors": []
}
```
