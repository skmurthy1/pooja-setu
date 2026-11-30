#!/usr/bin/env bash
# ============================================================================
# Shared values for the PoojaSetu deploy scripts. Override in the environment:
#
#   APP_ROOT=/root/pooja2 ./deploy/publish.sh
#
# The box at 189.72.183.121 also runs Nexora Books (pm2 `nexora`, 3000), the
# grocery prototype (pm2 `grocery`, 3100), WordPress and a money-tracker, all
# behind one Caddy container that owns 80/443. PoojaSetu is a static site, so
# it gets its own directory, pm2 name and port, and reuses the existing Caddy
# route only by changing which port that route proxies to.
# ============================================================================

SSH_TARGET="${SSH_TARGET:-root@189.72.183.121}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/nexora_kvm1_ed25519}"

APP_ROOT="${APP_ROOT:-/root/pooja}"
APP_NAME="${APP_NAME:-pooja}"
APP_PORT="${APP_PORT:-3200}"
APP_BIND_HOST="${APP_BIND_HOST:-172.17.0.1}"

DOMAIN="${DOMAIN:-nexorasoftwares.store}"

# The app being replaced: its pm2 process, port, hourly cron and site route.
OLD_APP_NAME="${OLD_APP_NAME:-grocery}"
OLD_APP_PORT="${OLD_APP_PORT:-3100}"

KEEP_RELEASES="${KEEP_RELEASES:-3}"

CADDY_CONTAINER="${CADDY_CONTAINER:-secure-wordpress-nexorabooks-route-caddy-1}"
CADDY_COMPOSE="${CADDY_COMPOSE:-/docker/secure-wordpress-nexorabooks-route/docker-compose.yml}"
