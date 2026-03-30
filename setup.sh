#!/bin/bash

# ============================================================
#  TaxHacker Telegram Bot — AWS EC2 One-Click Setup Script
#  Tested on: Ubuntu 22.04 LTS / Amazon Linux 2023
#  Usage: curl -fsSL <url>/setup.sh | bash
#         OR: chmod +x setup.sh && ./setup.sh
# ============================================================

set -e

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m'

REPO_URL="https://github.com/hiaistudent-jpg/TaxHacker-Tg-Bot.git"
APP_DIR="/opt/taxhacker"
APP_USER="taxhacker"
NODE_VERSION="20"
PM2_APP_NAME="taxhacker-bot"

log()  { echo -e "${GREEN}[✓]${NC} $1"; }
info() { echo -e "${BLUE}[i]${NC} $1"; }
warn() { echo -e "${YELLOW}[!]${NC} $1"; }
err()  { echo -e "${RED}[✗]${NC} $1"; exit 1; }
step() { echo -e "\n${CYAN}━━━ $1 ━━━${NC}"; }

# ─── Root check ───────────────────────────────────────────
if [ "$EUID" -ne 0 ]; then
  err "Please run as root: sudo bash setup.sh"
fi

echo ""
echo -e "${CYAN}"
echo "  ████████╗ █████╗ ██╗  ██╗██╗  ██╗ █████╗  ██████╗██╗  ██╗███████╗██████╗ "
echo "     ██╔══╝██╔══██╗╚██╗██╔╝██║  ██║██╔══██╗██╔════╝██║ ██╔╝██╔════╝██╔══██╗"
echo "     ██║   ███████║ ╚███╔╝ ███████║███████║██║     █████╔╝ █████╗  ██████╔╝"
echo "     ██║   ██╔══██║ ██╔██╗ ██╔══██║██╔══██║██║     ██╔═██╗ ██╔══╝  ██╔══██╗"
echo "     ██║   ██║  ██║██╔╝ ██╗██║  ██║██║  ██║╚██████╗██║  ██╗███████╗██║  ██║"
echo "     ╚═╝   ╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝╚═╝  ╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝╚═╝  ╚═╝"
echo -e "${NC}"
echo -e "         ${YELLOW}Telegram Bot — AWS EC2 One-Click Setup${NC}"
echo ""

# ─── Detect OS ────────────────────────────────────────────
step "Detecting OS"
if [ -f /etc/os-release ]; then
  . /etc/os-release
  OS=$ID
  OS_VERSION=$VERSION_ID
else
  err "Cannot detect OS. Supported: Ubuntu 22.04, Amazon Linux 2023"
fi
log "Detected: $PRETTY_NAME"

# ─── System Update ────────────────────────────────────────
step "Updating system packages"
if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
  apt-get update -qq
  apt-get install -y -qq curl git unzip wget gnupg2 lsb-release software-properties-common
elif [ "$OS" = "amzn" ]; then
  dnf update -y -q
  dnf install -y -q curl git unzip wget
else
  err "Unsupported OS: $OS. Please use Ubuntu 22.04 or Amazon Linux 2023."
fi
log "System packages updated"

# ─── Node.js ──────────────────────────────────────────────
step "Installing Node.js $NODE_VERSION"
if command -v node &> /dev/null; then
  CURRENT_NODE=$(node --version | cut -d. -f1 | tr -d 'v')
  if [ "$CURRENT_NODE" -ge "$NODE_VERSION" ]; then
    log "Node.js $(node --version) already installed"
  else
    warn "Old Node.js version found. Upgrading..."
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y nodejs
  fi
else
  if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
    curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION}.x | bash -
    apt-get install -y nodejs
  elif [ "$OS" = "amzn" ]; then
    dnf install -y nodejs20
  fi
fi
log "Node.js $(node --version) ready"
log "npm $(npm --version) ready"

# ─── PostgreSQL ───────────────────────────────────────────
step "Installing PostgreSQL"
if command -v psql &> /dev/null; then
  log "PostgreSQL already installed: $(psql --version)"
else
  if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
    sh -c 'echo "deb http://apt.postgresql.org/pub/repos/apt $(lsb_release -cs)-pgdg main" > /etc/apt/sources.list.d/pgdg.list'
    wget --quiet -O - https://www.postgresql.org/media/keys/ACCC4CF8.asc | apt-key add -
    apt-get update -qq
    apt-get install -y postgresql postgresql-contrib
  elif [ "$OS" = "amzn" ]; then
    dnf install -y postgresql15 postgresql15-server
    /usr/bin/postgresql-setup --initdb
  fi
fi

# Start & enable PostgreSQL
if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
  systemctl enable --now postgresql
elif [ "$OS" = "amzn" ]; then
  systemctl enable --now postgresql
fi
log "PostgreSQL running"

# ─── Ghostscript (for PDF parsing) ────────────────────────
step "Installing Ghostscript (PDF support)"
if command -v gs &> /dev/null; then
  log "Ghostscript already installed"
else
  if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
    apt-get install -y -qq ghostscript
  elif [ "$OS" = "amzn" ]; then
    dnf install -y ghostscript
  fi
fi
log "Ghostscript $(gs --version) installed"

# ─── PM2 ──────────────────────────────────────────────────
step "Installing PM2 (process manager)"
if command -v pm2 &> /dev/null; then
  log "PM2 already installed"
else
  npm install -g pm2 -q
fi
log "PM2 $(pm2 --version) ready"

# ─── Create app user ──────────────────────────────────────
step "Creating system user: $APP_USER"
if id "$APP_USER" &>/dev/null; then
  log "User '$APP_USER' already exists"
else
  useradd -r -m -d /home/$APP_USER -s /bin/bash $APP_USER
  log "User '$APP_USER' created"
fi

# ─── Setup PostgreSQL database ────────────────────────────
step "Setting up PostgreSQL database"
DB_NAME="taxhacker"
DB_USER="taxhacker"
DB_PASS=$(openssl rand -base64 24 | tr -d '/+=' | head -c 28)

sudo -u postgres psql -tc "SELECT 1 FROM pg_user WHERE usename = '$DB_USER'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER $DB_USER WITH PASSWORD '$DB_PASS';"

sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname = '$DB_NAME'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE $DB_NAME OWNER $DB_USER;"

sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE $DB_NAME TO $DB_USER;"
DATABASE_URL="postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"
log "Database '$DB_NAME' ready"

# ─── Clone / Update repo ──────────────────────────────────
step "Cloning TaxHacker repository"
if [ -d "$APP_DIR/.git" ]; then
  warn "Repo already exists at $APP_DIR — pulling latest changes"
  git -C "$APP_DIR" pull
else
  git clone "$REPO_URL" "$APP_DIR"
fi
chown -R $APP_USER:$APP_USER "$APP_DIR"
log "Code ready at $APP_DIR"

# ─── Collect user config ──────────────────────────────────
step "Configuration"
echo ""
echo -e "${YELLOW}Please provide the following values:${NC}"
echo ""

read -rp "  Telegram Bot Token (from @BotFather): " BOT_TOKEN
if [ -z "$BOT_TOKEN" ]; then
  err "TELEGRAM_BOT_TOKEN is required."
fi

read -rp "  OpenAI API Key (press Enter to skip): " OPENAI_KEY
read -rp "  Google Gemini API Key (press Enter to skip): " GOOGLE_KEY
read -rp "  Mistral API Key (press Enter to skip): " MISTRAL_KEY

if [ -z "$OPENAI_KEY" ] && [ -z "$GOOGLE_KEY" ] && [ -z "$MISTRAL_KEY" ]; then
  warn "No AI key provided — you can add them later via /settings in the bot"
fi

BETTER_AUTH_SECRET=$(openssl rand -hex 32)

# ─── Create .env ──────────────────────────────────────────
step "Creating .env configuration"
cat > "$APP_DIR/.env" << EOF
# Database
DATABASE_URL="${DATABASE_URL}"

# Auth
BETTER_AUTH_SECRET="${BETTER_AUTH_SECRET}"

# Telegram
TELEGRAM_BOT_TOKEN="${BOT_TOKEN}"

# Self-hosted mode
SELF_HOSTED_MODE=true
UPLOAD_PATH="./data/uploads"
NODE_ENV=production

# AI Providers
OPENAI_API_KEY="${OPENAI_KEY}"
OPENAI_MODEL_NAME="gpt-4o-mini"
GOOGLE_API_KEY="${GOOGLE_KEY}"
GOOGLE_MODEL_NAME="gemini-2.5-flash"
MISTRAL_API_KEY="${MISTRAL_KEY}"
MISTRAL_MODEL_NAME="mistral-medium-latest"
EOF

chown $APP_USER:$APP_USER "$APP_DIR/.env"
chmod 600 "$APP_DIR/.env"
log ".env created"

# ─── Create uploads dir ───────────────────────────────────
mkdir -p "$APP_DIR/data/uploads"
chown -R $APP_USER:$APP_USER "$APP_DIR/data"
log "Upload directory created"

# ─── Install dependencies ─────────────────────────────────
step "Installing Node.js dependencies"
cd "$APP_DIR"
sudo -u $APP_USER npm install --production=false
log "Dependencies installed"

# ─── Prisma migrate ───────────────────────────────────────
step "Running database migrations"
cd "$APP_DIR"
sudo -u $APP_USER npx prisma generate
sudo -u $APP_USER DATABASE_URL="$DATABASE_URL" npx prisma migrate deploy
log "Database schema applied"

# ─── Start with PM2 ───────────────────────────────────────
step "Starting bot with PM2"
cd "$APP_DIR"

sudo -u $APP_USER pm2 delete $PM2_APP_NAME 2>/dev/null || true
sudo -u $APP_USER pm2 start "npm run bot" \
  --name "$PM2_APP_NAME" \
  --restart-delay=5000 \
  --max-restarts=10

sudo -u $APP_USER pm2 save

# Setup PM2 startup on boot
PM2_STARTUP=$(sudo -u $APP_USER pm2 startup systemd -u $APP_USER --hp /home/$APP_USER 2>&1 | grep "sudo env")
if [ -n "$PM2_STARTUP" ]; then
  eval "$PM2_STARTUP" 2>/dev/null || true
fi
log "Bot started with PM2"

# ─── Firewall (optional) ──────────────────────────────────
step "Configuring firewall (SSH only — bot uses outbound only)"
if command -v ufw &>/dev/null; then
  ufw allow 22/tcp
  ufw --force enable
  log "UFW enabled (SSH port 22 open)"
elif command -v firewall-cmd &>/dev/null; then
  firewall-cmd --permanent --add-service=ssh
  firewall-cmd --reload
  log "firewalld configured (SSH open)"
fi

# ─── Done! ────────────────────────────────────────────────
echo ""
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo -e "${GREEN}  ✅  TaxHacker Telegram Bot successfully deployed!${NC}"
echo -e "${GREEN}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${NC}"
echo ""
echo -e "  📁 App directory:    ${CYAN}$APP_DIR${NC}"
echo -e "  🗄  Database:         ${CYAN}$DATABASE_URL${NC}"
echo -e "  📋 PM2 app name:     ${CYAN}$PM2_APP_NAME${NC}"
echo ""
echo -e "  ${YELLOW}Useful commands:${NC}"
echo -e "  pm2 status                  — bot ka status dekhein"
echo -e "  pm2 logs $PM2_APP_NAME      — live logs dekhein"
echo -e "  pm2 restart $PM2_APP_NAME   — bot restart karein"
echo -e "  pm2 stop $PM2_APP_NAME      — bot band karein"
echo ""
echo -e "  ${YELLOW}Now open Telegram and send /start to your bot!${NC}"
echo ""
