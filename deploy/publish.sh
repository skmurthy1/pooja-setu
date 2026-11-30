#!/usr/bin/env bash
# ============================================================================
# PoojaSetu — publish the app, admin console, plan and model.
# Run from the project root on your machine (Git Bash on Windows):
#
#   ./deploy/publish.sh              build a new release and repoint the domain
#   ./deploy/publish.sh --status     pm2 / port / releases / live response
#
# app/index.html is rebuilt from app/src/template.html by
# tools/build-app.cjs, then shipped with app/admin.html, the seeding data and
# the two downloads. The box runs deploy/server.cjs under pm2 `pooja` on the
# docker bridge: it serves the site, keeps prices/stock/orders in SQLite under
# $APP_ROOT/data and exposes /admin; Caddy owns HTTPS and proxies the domain.
# ============================================================================
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT="$(dirname "$HERE")"

# shellcheck source=/dev/null
. "$HERE/config.sh"

MODE="${1:-deploy}"
TS="$(date -u +%Y%m%d%H%M%S)"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

ssh_run() {
  ssh -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new -o ServerAliveInterval=15 \
      "$SSH_TARGET" "$@"
}
scp_to() {
  scp -i "$SSH_KEY" -o StrictHostKeyChecking=accept-new "$@"
}

echo "==> target $SSH_TARGET  app_root $APP_ROOT  port $APP_PORT  domain $DOMAIN"

case "$MODE" in
  --status)
    ssh_run "echo '--- releases ---'; ls -1dt $APP_ROOT/releases/*/ 2>/dev/null | head -5;
             echo '--- current -> '\$(readlink -f $APP_ROOT/current 2>/dev/null || echo none);
             echo '--- pm2 ---'; pm2 ls;
             echo '--- listening ---'; ss -ltn | grep -E '172.17.0.1:($APP_PORT|$OLD_APP_PORT)' || echo 'nothing';
             echo '--- bridge response ---'; curl -s -o /dev/null -w 'HTTP %{http_code}\n' --max-time 5 http://$APP_BIND_HOST:$APP_PORT/ || true;
             echo '--- database ---'; curl -s --max-time 5 http://$APP_BIND_HOST:$APP_PORT/healthz || echo 'no answer';
             echo; echo '--- admin ---'; curl -s -o /dev/null -w 'HTTP %{http_code}\n' --max-time 5 http://$APP_BIND_HOST:$APP_PORT/admin;
             echo '--- data dir ---'; ls -la $APP_ROOT/data 2>/dev/null || echo 'no data dir';
             echo '--- backups ---'; ls -1t $APP_ROOT/backups 2>/dev/null | head -5 || echo 'none'; echo -n 'latest: '; cat $APP_ROOT/backups/latest.txt 2>/dev/null || echo none;
             echo '--- backup cron ---'; crontab -l 2>/dev/null | grep -F '$APP_NAME-backup.sh' || echo 'NO CRON LINE';
             echo '--- caddy route port ---'; docker exec $CADDY_CONTAINER grep -A2 'host.docker.internal' /etc/caddy/Caddyfile | grep -E 'nexorasoftwares.store|host.docker.internal' | head -6;
             echo '--- host caddyfile ---'; ls -l $CADDY_FILE 2>/dev/null || echo 'no host file';
             echo '--- revisions ---'; curl -s --max-time 5 http://$APP_BIND_HOST:$APP_PORT/api/rev || echo 'no answer';
             echo; echo '--- public ---'; curl -s -o /dev/null -w 'https://$DOMAIN -> HTTP %{http_code}\n' --max-time 20 https://$DOMAIN/ || true"
    exit 0
    ;;
  deploy) ;;
  *)
    echo "unknown mode: $MODE (use --status or nothing)" >&2
    exit 2
    ;;
esac

[ -f "$ROOT/app/index.html" ] || { echo "!!! app/index.html missing — run node tools/build-app.cjs" >&2; exit 1; }
[ -f "$ROOT/app/admin.html" ] || { echo "!!! app/admin.html missing" >&2; exit 1; }
[ -f "$HERE/backup.sh" ] || { echo "!!! deploy/backup.sh missing" >&2; exit 1; }
[ -f "$ROOT/docs/business-blueprint.docx" ] || { echo "!!! docs/business-blueprint.docx missing" >&2; exit 1; }
[ -f "$ROOT/finance/pooja-financial-model.xlsx" ] || { echo "!!! finance/pooja-financial-model.xlsx missing" >&2; exit 1; }

echo "==> rebuilding the single-file app"
( cd "$ROOT" && node tools/build-app.cjs )

SITE="$STAGE/site"
mkdir -p "$SITE/data" "$SITE/downloads"
cp "$ROOT/app/index.html" "$SITE/index.html"
cp "$ROOT/app/admin.html" "$SITE/admin.html"
cp "$ROOT/app/data/items.json" "$ROOT/app/data/kits.json" "$ROOT/app/data/price-history.json" "$SITE/data/"
cp "$ROOT/docs/business-blueprint.docx" "$SITE/downloads/PoojaSetu-business-plan.docx"
cp "$ROOT/finance/pooja-financial-model.xlsx" "$SITE/downloads/PoojaSetu-financial-model.xlsx"

tar -czf "$STAGE/pooja-$TS.tgz" -C "$SITE" .
echo "    $(du -h "$STAGE/pooja-$TS.tgz" | cut -f1) site"

echo "==> uploading"
ssh_run "mkdir -p '$APP_ROOT/incoming'"
scp_to -q "$STAGE/pooja-$TS.tgz" "$HERE/server.cjs" "$HERE/ecosystem.config.cjs" "$HERE/backup.sh" "$SSH_TARGET:$APP_ROOT/incoming/"
ssh_run "cp '$APP_ROOT/incoming/ecosystem.config.cjs' '$APP_ROOT/incoming/ecosystem-$TS.cjs'"

echo "==> installing release and repointing $DOMAIN"
ssh_run "APP_ROOT='$APP_ROOT' APP_NAME='$APP_NAME' APP_PORT='$APP_PORT' APP_BIND_HOST='$APP_BIND_HOST' \
         DOMAIN='$DOMAIN' OLD_APP_NAME='$OLD_APP_NAME' OLD_APP_PORT='$OLD_APP_PORT' RETIRE_OLD_APP='$RETIRE_OLD_APP' KEEP_RELEASES='$KEEP_RELEASES' \
         CADDY_CONTAINER='$CADDY_CONTAINER' CADDY_COMPOSE='$CADDY_COMPOSE' CADDY_FILE='$CADDY_FILE' \
         bash -s -- '$APP_ROOT/incoming/pooja-$TS.tgz' '$APP_ROOT/incoming/ecosystem-$TS.cjs'" < "$HERE/remote-install.sh"

echo
echo "==> checking https://$DOMAIN from here"
for host in "$DOMAIN" "www.$DOMAIN"; do
  printf '%-40s ' "$host"
  body="$(curl -s --max-time 25 "https://$host/" || true)"
  code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 25 "https://$host/" || echo 000)"
  title="$(printf '%s' "$body" | grep -oiE '<title>[^<]*</title>' | head -1 | sed 's/<[^>]*>//g' || true)"
  echo "HTTP $code  ${title:0:70}"
done
printf '%-40s ' "plan download"
curl -s -o /dev/null -w 'HTTP %{http_code} %{size_download} bytes\n' --max-time 25 "https://$DOMAIN/downloads/PoojaSetu-business-plan.docx"
printf '%-40s ' "model download"
curl -s -o /dev/null -w 'HTTP %{http_code} %{size_download} bytes\n' --max-time 25 "https://$DOMAIN/downloads/PoojaSetu-financial-model.xlsx"
printf '%-40s ' "admin page"
curl -s -o /dev/null -w 'HTTP %{http_code}\n' --max-time 25 "https://$DOMAIN/admin"
printf '%-40s ' "catalogue api"
curl -s --max-time 25 "https://$DOMAIN/api/catalogue" | head -c 160 || true
echo
printf '%-40s ' "database"
curl -s --max-time 25 "https://$DOMAIN/healthz"
echo
printf '%-40s ' "revisions"
curl -s --max-time 25 "https://$DOMAIN/api/rev"
echo
