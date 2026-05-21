# Günlük GTA VI Workflow

**Tetikleyici:** Saat 09:00 UTC (Netlify cron-gta6 fonksiyonu)
**Hedef:** 6 yeni GTA VI makalesi (2 konu × 3 locale = 6 artikel)

## Adımlar

### 1. Research (research skill)
```
Input:
  game_key: "gta6"
  topic_count: 2
  content_type: "any"

Arama odakları:
  - Bugünkü GTA VI haberleri
  - Son 7 gündeki en popüler Reddit/forum konuları
  - Rockstar Newswire güncellemeleri
  - YouTube GTA VI trending aramaları
```

### 2. Konu Seçimi
- Araştırmadan gelen konuları önceliklendir
- Öncelik: freshness=today > this_week
- Monetization potansiyeli olanları öne al
- Daha önce yazılan konularla çakışma var mı kontrol et

### 3. Makale Yazma (write_article skill × 2)
Her konu için 4 dilde makale yaz:
```
Konu 1: write_article(topic1, "tr") + write_article(topic1, "en") + ...
Konu 2: write_article(topic2, "tr") + write_article(topic2, "en") + ...
```

### 4. Kalite Kontrolü
- Her makalenin quality_score ≥ 70 olduğunu doğrula
- 70 altı → Yeniden yaz (farklı angle ile)
- 2. denemede de 70 altı → Atla, raporla

### 5. Yayınlama (publish skill × 2)
```
İstek 1: [tr_topic1, en_topic1, de_topic1, es_topic1]
İstek 2: [tr_topic2, en_topic2, de_topic2, es_topic2]
```

### 6. Rapor
```json
{
  "workflow": "daily_gta6",
  "date": "2026-05-21T09:00:00Z",
  "topics_researched": 2,
  "articles_published": 6,
  "articles_skipped": 0,
  "avg_quality_score": 83,
  "translation_groups": ["uuid1", "uuid2"]
}
```

## Örnek Konu Fikirleri
- "GTA 6 launch trailer analysis: every easter egg found"
- "GTA VI price and editions: everything we know"
- "GTA 6 release date: insider confirms October 2026"
- "GTA Online integration with GTA 6: what Rockstar said"
