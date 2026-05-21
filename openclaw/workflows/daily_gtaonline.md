# Günlük GTA Online Workflow

**Tetikleyici:** Saat 12:00 UTC (Netlify cron-gtaonline fonksiyonu)
**Hedef:** 3 yeni GTA Online makalesi (1 konu × 3 locale)

## Adımlar

### 1. Haftalık Update Araştırması
```
Önce kontrol et:
  - https://www.rockstargames.com/newswire (haftalık bonus)
  - Reddit r/gtaonline "weekly" flair
  - GTAForums GTA Online bölümü

Arama sorguları:
  "GTA Online weekly update this week" (EN)
  "GTA Online esta semana" (ES)
  "GTA Online diese Woche" (DE)
  "GTA Online bu hafta bonus" (TR)
```

### 2. İçerik Tipi Belirleme
| Bulunan içerik | Kategori |
|----------------|----------|
| Haftalık bonus/para/XP | `news` |
| Yeni araç/silah | `gameplay` |
| Yeni heist/mission | `gameplay` |
| Event/festival | `news` |
| Update patch notes | `news` |
| Rehber/strateji | `other` |

### 3. Makale Yazma
```
write_article(
  topic: "GTA Online Haftalık Güncelleme - [Tarih]",
  locales: ["tr", "en", "de", "es"],
  game_key: "gta_online",
  content_type: "news"
)
```

**TR başlık formatı:** "GTA Online Bu Hafta: [Bonus Türü] [Tarih]"
**EN başlık formatı:** "GTA Online Weekly Update [Month DD]: [Key Feature]"

### 4. Yayınlama
```
POST /api/external/articles
{ articles: [tr, en, de, es], game_key: "gta_online" }
```

## Özel Kurallar
- Her Salı Rockstar yeni haftalık bonusları açıklar → Salı yayını öncelikli
- Eğer bu hafta yeni içerik yoksa → GTA Online rehber/strateji yaz
- Double money haftaları → Mutlaka haber yap (yüksek trafik)
