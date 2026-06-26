#!/usr/bin/env bash
# ═══════════════════════════════════════════════════════════════
#  NexaBank Linux Deployment Script
#  GitHub: https://github.com/sufyanwithcode/nexabank
#  Usage:  sudo bash deploy.sh [--fresh | --update | --rollback]
# ═══════════════════════════════════════════════════════════════
set -euo pipefail

REPO="https://github.com/sufyanwithcode/nexabank.git"
APP_DIR="/opt/nexabank"
COMPOSE_FILE="$APP_DIR/docker-compose.yml"
LOG_FILE="/var/log/nexabank-deploy.log"

RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; BLUE='\033[0;34m'; NC='\033[0m'
log()  { echo -e "${GREEN}[$(date '+%Y-%m-%d %H:%M:%S')] ✅ $*${NC}" | tee -a "$LOG_FILE"; }
warn() { echo -e "${YELLOW}[$(date '+%Y-%m-%d %H:%M:%S')] ⚠️  $*${NC}" | tee -a "$LOG_FILE"; }
err()  { echo -e "${RED}[$(date '+%Y-%m-%d %H:%M:%S')] ❌ $*${NC}" | tee -a "$LOG_FILE"; exit 1; }
info() { echo -e "${BLUE}[$(date '+%Y-%m-%d %H:%M:%S')] ℹ️  $*${NC}" | tee -a "$LOG_FILE"; }

check_root() { [[ $EUID -eq 0 ]] || err "Run as root: sudo bash $0"; }

install_docker() {
  if command -v docker &>/dev/null; then
    log "Docker already installed: $(docker --version)"; return
  fi
  info "Installing Docker…"
  apt-get update -qq
  apt-get install -y -qq ca-certificates curl gnupg
  install -m 0755 -d /etc/apt/keyrings
  curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /etc/apt/keyrings/docker.gpg
  chmod a+r /etc/apt/keyrings/docker.gpg
  echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" \
    | tee /etc/apt/sources.list.d/docker.list > /dev/null
  apt-get update -qq
  apt-get install -y -qq docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
  systemctl enable --now docker
  log "Docker installed: $(docker --version)"
}

setup_app_dir() {
  mkdir -p "$APP_DIR" /var/log
  if [[ ! -d "$APP_DIR/.git" ]]; then
    info "Cloning repository…"
    git clone "$REPO" "$APP_DIR"
  else
    info "Repository already cloned"
  fi
}

setup_env() {
  if [[ ! -f "$APP_DIR/.env" ]]; then
    warn ".env not found – creating from example"
    cp "$APP_DIR/.env.example" "$APP_DIR/.env"
    warn "IMPORTANT: Edit $APP_DIR/.env with your secrets before continuing!"
    warn "Run: nano $APP_DIR/.env"
    read -r -p "Press ENTER after editing .env to continue…"
  else
    log ".env found"
  fi
}

setup_firewall() {
  if command -v ufw &>/dev/null; then
    ufw allow 22/tcp
    ufw allow 80/tcp
    ufw allow 443/tcp
    ufw --force enable
    log "Firewall configured"
  fi
}

deploy_fresh() {
  check_root
  install_docker
  setup_app_dir
  setup_env
  setup_firewall

  info "Starting NexaBank (fresh deploy)…"
  cd "$APP_DIR"
  docker compose pull
  docker compose up -d --build
  sleep 5
  health_check
  log "🏦 NexaBank deployed successfully!"
  print_summary
}

deploy_update() {
  check_root
  info "Updating NexaBank…"
  cd "$APP_DIR"

  # Backup DB
  info "Backing up database…"
  docker compose exec -T postgres pg_dump -U nexabank_user nexabank > "/var/backups/nexabank_$(date +%Y%m%d_%H%M%S).sql" 2>/dev/null || warn "DB backup failed"

  git pull origin main
  docker compose pull
  docker compose up -d --remove-orphans
  docker system prune -f
  sleep 5
  health_check
  log "✅ NexaBank updated!"
}

deploy_rollback() {
  warn "Rolling back to previous version…"
  cd "$APP_DIR"
  git reset --hard HEAD~1
  docker compose up -d --build
  log "Rollback complete"
}

health_check() {
  info "Running health checks…"
  local retries=0
  until curl -sf http://localhost:5000/api/health &>/dev/null || [[ $retries -ge 10 ]]; do
    sleep 3; ((retries++))
    warn "Waiting for backend… ($retries/10)"
  done
  if curl -sf http://localhost:5000/api/health &>/dev/null; then
    log "Backend healthy ✅"
  else
    err "Backend health check failed! Check: docker compose logs backend"
  fi
}

print_summary() {
  echo ""
  echo -e "${GREEN}══════════════════════════════════════════════${NC}"
  echo -e "${GREEN}  🏦 NexaBank is LIVE!${NC}"
  echo -e "${GREEN}══════════════════════════════════════════════${NC}"
  echo -e "  Frontend:   ${BLUE}http://$(curl -s ifconfig.me)${NC}"
  echo -e "  Backend:    ${BLUE}http://$(curl -s ifconfig.me):5000/api/health${NC}"
  echo -e "  PgAdmin:    ${BLUE}http://$(curl -s ifconfig.me):5050${NC}"
  echo -e "  Admin:      admin@nexabank.com / Admin@2024"
  echo -e "  GitHub:     https://github.com/sufyanwithcode/nexabank"
  echo -e "${GREEN}══════════════════════════════════════════════${NC}"
}

# ── Entry point ─────────────────────────────────────
MODE="${1:---fresh}"
case "$MODE" in
  --fresh)    deploy_fresh    ;;
  --update)   deploy_update   ;;
  --rollback) deploy_rollback ;;
  *) echo "Usage: $0 [--fresh|--update|--rollback]"; exit 1 ;;
esac
