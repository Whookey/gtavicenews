# Haftalık Strateji Workflow

**Tetikleyici:** Her Pazartesi 08:00 UTC (Netlify cron-strategy fonksiyonu)
**Hedef:** GTA Serisi editorial + haftalık içerik planı

## Adımlar

### 1. Geçen Hafta Analizi
```
Sorgula: GET /api/cron/status

Bak:
- Hangi oyunlar en az içerik aldı?
- Hangi kategoriler eksik?
- Ortalama kalite skoru neydi?
- Hangi pipeline run'lar başarısız oldu?
```

### 2. GTA Serisi Editoryel (her hafta)
```
write_article(
  game_key: "gta_series",
  content_type: "analysis",
  topic: Bu hafta için en alakalı seri konusu
)

Olası konular:
- "GTA serisinin 30 yılı: Nasıl değişti?"
- "Her GTA oyunu puana göre sıralandı"
- "GTA VI Rockstar'ın en büyük bahsi neden?"
- "GTA serisindeki gizli bağlantılar"
- "GTA'nın kültürel etkisi ve tartışmaları"
```

### 3. Boşluk Analizi
```
Bu hafta eksik kalan oyunlar için öncelik sırası belirle:
  1. Hiç içerik olmayan oyunlar → Maksimum öncelik
  2. 1-2 makale olan oyunlar → Yüksek öncelik  
  3. 3+ makale olan oyunlar → Normal öncelik
```

### 4. Özel Günler Kontrolü
```
Bu hafta içinde:
- Herhangi bir GTA oyununun doğum günü var mı?
- Rockstar özel etkinlik açıkladı mı?
- GTA VI ile ilgili önemli tarih var mı?

Varsa → İlgili workflow'a ekstra görev gönder
```

### 5. Haftalık Rapor
```json
{
  "week": "2026-W21",
  "last_week": {
    "total_articles": 42,
    "by_game": { "gta6": 12, "gta_online": 6, "gta5": 8, ... },
    "avg_quality": 82,
    "failed_runs": 1
  },
  "this_week_priority": ["gta4", "gta3"],
  "special_dates": [],
  "series_article_published": true
}
```
