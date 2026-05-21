# Günlük Klasik GTA Workflow

**Tetikleyici:** Saat 18:00 UTC (Netlify cron-classic fonksiyonu)
**Hedef:** 3 yeni klasik GTA makalesi (1 konu × 3 locale)

## Rotasyon (gün → oyun)
| Gün | Oyun | game_key |
|-----|------|----------|
| Pazartesi | GTA V | `gta5` |
| Salı | GTA San Andreas | `gta_sa` |
| Çarşamba | GTA IV | `gta4` |
| Perşembe | GTA Vice City | `gta_vc` |
| Cuma | GTA III | `gta3` |
| Cumartesi | GTA V (tekrar) | `gta5` |
| Pazar | GTA Serisi | `gta_series` |

## Adımlar

### 1. Bugünün Oyununu Belirle
```
today_game = CLASSIC_ROTATION[day_of_week]
```

### 2. Araştırma
```
İçerik öncelikleri (sırayla):
1. Bu oyun için son 7 günde çıkan haberler var mı?
2. Aktif mod projeleri veya community news?
3. Oyunun tarihi/dönüm noktası (anniversary, speedrun record)?
4. GTA VI ile karşılaştırma açısı?
5. Rehber/strateji içeriği
```

### 3. İçerik Tipleri (oyuna göre)

**GTA V:**
- Mod haberleri (LSPDFR güncellemeleri, büyük mod paketleri)
- Speedrun rekorları (any%, category records)
- PS5/Xbox Series X enhanced version nedir
- 12 yıl sonra neden hala oynanıyor

**GTA San Andreas:**
- Definitive Edition güncellemeleri
- SA-MP/MTA:SA topluluk haberleri
- CJ karakter analizi (GTA VI ile karşılaştırma)
- 20+ yıl sonra hala trending olan içerikler

**GTA IV:**
- Remaster/remake söylentileri
- iCEnhancer ve grafik modları
- Liberty City → NYC karşılaştırma
- Niko Bellic hikaye derinliği

**GTA Vice City:**
- GTA VI Vice City bağlantısı (en önemli!)
- 1980s Miami kültürü ve oyun
- Definitive Edition mevcut durum
- Tommy Vercetti ve Ray Liotta mirası

**GTA III:**
- 3D open-world gaming'in başlangıcı
- Definitive Edition
- Sessiz protagonist vs modern karakter

**GTA Serisi:**
- Tüm oyunları sırala (en iyiden en kötüye)
- Satış rakamları ve başarılar
- Serinin evrimi (top-down → 3D → next-gen)

### 4. Makale Yazma ve Yayınlama
```
write_article(today_game, all_locales)
publish([tr, en, de, es])
```
