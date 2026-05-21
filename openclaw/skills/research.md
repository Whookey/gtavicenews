# Trend Research Skill

## Amaç
Verilen oyun için güncel, arama hacmi yüksek, yayınlanabilir konu bul.

## Input
```json
{
  "game_key": "gta6|gta_online|gta5|gta4|gta_sa|gta_vc|gta3|gta_series",
  "topic_count": 2,
  "content_type": "news|guide|comparison|buying_guide|analysis|any"
}
```

## Arama Stratejisi

### GTA VI Aramaları
- `"GTA 6" OR "GTA VI" inurl:news site:ign.com OR site:gamespot.com OR site:eurogamer.net`
- `"Grand Theft Auto 6" leak OR trailer OR release site:reddit.com/r/GTAVI`
- `"GTA 6" Türkiye fiyat OR çıkış tarihi OR Türkçe dil desteği`
- `"GTA VI" gameplay OR story OR characters 2026`

### GTA Online Aramaları
- `"GTA Online" weekly update bonus this week site:rockstargames.com OR site:reddit.com`
- `"GTA Online" new vehicle OR weapon OR property 2025`
- `"GTA Online" double money RP event`

### Klasik GTA Aramaları
- `"GTA [OYUN]" mod OR remaster OR anniversary 2025`
- `"GTA [OYUN]" vs "GTA VI" comparison`
- `"GTA [OYUN]" best tips tricks guide`

### Dil Bazlı Aramalar
**TR:** `site:ekşisözlük.com OR site:technopat.net OR site:donanimhaber.com GTA {oyun}`
**EN:** `site:reddit.com/r/GTAVI OR site:reddit.com/r/GTA GTA {oyun} this week`
**DE:** `site:giga.de OR site:gamestar.de OR site:reddit.com/r/GTA_de GTA {oyun}`
**ES:** `site:taringa.net OR site:meristation.com GTA {oyun} esta semana`

## Output Format
```json
{
  "topics": [
    {
      "title": "Konu başlığı",
      "search_intent": "news|guide|buying|comparison|analysis",
      "target_keywords": {
        "tr": "türkçe anahtar kelime",
        "en": "english keyword",
        "de": "deutsches keyword",
        "es": "palabra clave español"
      },
      "estimated_volume": "low|medium|high",
      "monetization_potential": true,
      "source_urls": ["https://..."],
      "freshness": "today|this_week|this_month"
    }
  ],
  "game_key": "gta6",
  "researched_at": "2026-05-21T09:00:00Z"
}
```

## Konu Seçim Kriterleri (öncelik sırası)
1. Bugün veya bu hafta çıkan haberler (freshness: today/this_week)
2. Yüksek arama hacmi tahmini (high > medium > low)
3. Monetization potansiyeli olan (satın alma, karşılaştırma)
4. Birden fazla kaynaktan doğrulanmış (güvenilirlik)
5. Lokalize edilebilir (4 dil için uygun)
