#!/bin/bash
# GTAViceNews OpenClaw Agent Setup
# Bu script OpenClaw agent'ı kurar ve yapılandırır.
# Çalıştır: bash openclaw/setup.sh

set -e

echo "================================================"
echo "  GTAViceNews OpenClaw Agent Setup"
echo "================================================"

# ── 1. Bağımlılıkları kontrol et ────────────────────────────────────────────
echo ""
echo "1/6 Bağımlılıklar kontrol ediliyor..."

check_command() {
  if ! command -v "$1" &> /dev/null; then
    echo "  ✗ '$1' bulunamadı. Lütfen önce kurun."
    exit 1
  fi
  echo "  ✓ $1 bulundu"
}

check_command node
check_command npm
check_command curl

NODE_VERSION=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
  echo "  ✗ Node.js 18+ gerekli. Şu an: $(node --version)"
  exit 1
fi

# ── 2. OpenClaw kurulumu ────────────────────────────────────────────────────
echo ""
echo "2/6 OpenClaw kuruluyor..."

# OpenClaw paketini kur (clawhub üzerinden veya npm)
# Not: OpenClaw henüz erken erişim aşamasında olabilir.
# Aşağıdaki komutlardan birini dene:

if npm list -g openclaw &> /dev/null 2>&1; then
  echo "  ✓ OpenClaw zaten kurulu"
else
  echo "  Kurulum deneniyor: npm install -g openclaw"
  npm install -g openclaw 2>/dev/null || {
    echo "  ℹ OpenClaw npm'de bulunamadı."
    echo "  Alternatif: https://openclaw.dev adresinden manuel kurulum yapın."
    echo "  Şimdilik devam ediliyor..."
  }
fi

# ── 3. Plugin'ler ────────────────────────────────────────────────────────────
echo ""
echo "3/6 Plugin'ler kuruluyor..."

install_plugin() {
  echo "  clawhub install $1..."
  clawhub install "$1" 2>/dev/null || echo "  ℹ $1 plugin'i atlandı (openclaw kurulu değil)"
}

install_plugin web-browser
install_plugin http-client
install_plugin scheduler
install_plugin file-system

# ── 4. Environment variables ────────────────────────────────────────────────
echo ""
echo "4/6 Environment variables yapılandırılıyor..."

ENV_FILE="$(dirname "$0")/../.env.openclaw"

if [ -f "$ENV_FILE" ]; then
  echo "  ✓ .env.openclaw zaten mevcut"
else
  echo "  .env.openclaw oluşturuluyor..."
  cat > "$ENV_FILE" << 'ENVFILE'
# GTAViceNews OpenClaw Agent — Environment Variables
# Bu dosyayı kendi değerlerinizle doldurun

# GTAViceNews External API Key (zorunlu)
# .env.local'dan alın: EXTERNAL_API_KEY değeri
EXTERNAL_API_KEY=

# OpenAI API Key (araştırma için)
OPENAI_API_KEY=

# Site URL
SITE_URL=https://gtavicenews.com

# Opsiyonel: Slack webhook (raporlama için)
SLACK_WEBHOOK_URL=

# Opsiyonel: Hata bildirimi için email
ALERT_EMAIL=
ENVFILE

  echo "  ✓ .env.openclaw oluşturuldu"
  echo ""
  echo "  ⚠️  ÖNEMLI: .env.openclaw dosyasını düzenleyin ve"
  echo "      EXTERNAL_API_KEY ve OPENAI_API_KEY değerlerini girin!"
fi

# ── 5. .gitignore kontrolü ──────────────────────────────────────────────────
echo ""
echo "5/6 .gitignore kontrol ediliyor..."

GITIGNORE="$(dirname "$0")/../.gitignore"
if grep -q ".env.openclaw" "$GITIGNORE" 2>/dev/null; then
  echo "  ✓ .env.openclaw zaten .gitignore'da"
else
  echo ".env.openclaw" >> "$GITIGNORE"
  echo "  ✓ .env.openclaw .gitignore'a eklendi"
fi

# ── 6. Agent başlatma ────────────────────────────────────────────────────────
echo ""
echo "6/6 Agent yapılandırması test ediliyor..."

# API erişimini test et
SITE_URL="${SITE_URL:-https://gtavicenews.com}"
echo "  Site URL: $SITE_URL"

CRON_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "$SITE_URL/api/cron/status" 2>/dev/null || echo "000")
if [ "$CRON_STATUS" = "200" ]; then
  echo "  ✓ /api/cron/status erişilebilir"
else
  echo "  ⚠ /api/cron/status: HTTP $CRON_STATUS (site ulaşılamıyor olabilir)"
fi

# ── Özet ────────────────────────────────────────────────────────────────────
echo ""
echo "================================================"
echo "  Kurulum Tamamlandı!"
echo "================================================"
echo ""
echo "Sonraki adımlar:"
echo "  1. .env.openclaw dosyasını düzenleyin"
echo "  2. Agent başlatın:"
echo "     openclaw start --config openclaw/SOUL.md --env .env.openclaw"
echo ""
echo "Manuel test:"
echo "  # GTA VI workflow'unu tetikle:"
echo "  curl -X POST $SITE_URL/api/cron/gta6 \\"
echo "    -H 'Authorization: Bearer \$CRON_SECRET'"
echo ""
echo "  # Monitoring:"
echo "  curl $SITE_URL/api/cron/status"
echo ""
echo "Cron schedule (Netlify):"
echo "  09:00 UTC → GTA VI (6 makale)"
echo "  12:00 UTC → GTA Online (3 makale)"
echo "  18:00 UTC → Klasik GTA rotasyon (3 makale)"
echo "  Pazartesi 08:00 UTC → Haftalık strateji"
echo ""
