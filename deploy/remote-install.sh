#!/usr/bin/env bash
# ============================================================================
# Runs ON the server, pushed by publish.sh. Do not run locally.
#
# A release installs the site under releases/<TS>/site and flips `current`.
# server.cjs runs from $APP_ROOT with its SQLite database and secrets in
# $APP_ROOT/data, which survives releases (never delete or overwrite it).
# Then reload pm2, health-check the app AND its database, and repoint the
# existing Caddy site block from the old grocery port to this app's port.
# Two files must be edited for the route to survive a container recreate: the
# live /etc/caddy/Caddyfile AND the heredoc in the compose file that
# regenerates it. Caddy is reloaded, never restarted.
#
# The grocery prototype is still a live service on port 3100 (it serves
# nexorasoftwares.shop and has its own database), so this deploy leaves its pm2
# process and backup cron alone unless RETIRE_OLD_APP=1 is set explicitly.
# ============================================================================
set -euo pipefail

APP_ROOT="${APP_ROOT:?APP_ROOT required}"
APP_NAME="${APP_NAME:-pooja}"
APP_PORT="${APP_PORT:-3200}"
APP_BIND_HOST="${APP_BIND_HOST:-172.17.0.1}"
DOMAIN="${DOMAIN:-nexorasoftwares.store}"
OLD_APP_NAME="${OLD_APP_NAME:-grocery}"
OLD_APP_PORT="${OLD_APP_PORT:-3100}"
RETIRE_OLD_APP="${RETIRE_OLD_APP:-0}"
KEEP_RELEASES="${KEEP_RELEASES:-3}"
CADDY_CONTAINER="${CADDY_CONTAINER:-secure-wordpress-nexorabooks-route-caddy-1}"
CADDY_COMPOSE="${CADDY_COMPOSE:-/docker/secure-wordpress-nexorabooks-route/docker-compose.yml}"
CADDY_FILE="${CADDY_FILE:-/docker/secure-wordpress-nexorabooks-route/Caddyfile}"

SITE_TARBALL="${1:?usage: remote-install.sh <site tarball> <ecosystem file>}"
ECOSYSTEM_SRC="${2:?usage: remote-install.sh <site tarball> <ecosystem file>}"

TS="$(date -u +%Y%m%d%H%M%S)"
REL="$APP_ROOT/releases/$TS"
CURRENT="$APP_ROOT/current"
LOG="$APP_ROOT/logs/deploy-$TS.log"

mkdir -p "$APP_ROOT/releases" "$APP_ROOT/logs"
exec > >(tee -a "$LOG") 2>&1
echo "==> PoojaSetu release $TS  root $APP_ROOT  port $APP_PORT"

exec 9> "$APP_ROOT/.deploy.lock"
flock -n 9 || { echo "!!! another deploy holds the lock" >&2; exit 1; }

echo "--- unpack"
mkdir -p "$REL/site"
tar -xzf "$SITE_TARBALL" -C "$REL/site" --strip-components=1

# Persistent state: SQLite database + secrets.env. Created once, never shipped.
mkdir -p "$APP_ROOT/data"
chmod 700 "$APP_ROOT/data"

# server.cjs and the pm2 config live outside releases so every release is
# served by the same process.
install -m 0644 "$APP_ROOT/incoming/server.cjs" "$APP_ROOT/server.cjs"
install -m 0644 "$ECOSYSTEM_SRC" "$APP_ROOT/ecosystem.config.cjs"

PREV="$(readlink -f "$CURRENT" 2>/dev/null || true)"
ln -sfn "$REL" "$CURRENT"

start_or_reload() {
  if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
    pm2 reload "$APP_ROOT/ecosystem.config.cjs" --update-env >/dev/null
  else
    pm2 start "$APP_ROOT/ecosystem.config.cjs" >/dev/null
  fi
  pm2 save >/dev/null
}

healthy() {
  local i code
  for i in $(seq 1 15); do
    code="$(curl -s -o /dev/null -w '%{http_code}' --max-time 4 "http://$APP_BIND_HOST:$APP_PORT/" || echo 000)"
    [ "$code" = "200" ] && { echo "--- health OK (HTTP 200)"; return 0; }
    sleep 2
  done
  echo "--- health FAILED (last HTTP $code)"
  return 1
}

db_ok() {
  local i out
  for i in $(seq 1 10); do
    out="$(curl -s --max-time 4 "http://$APP_BIND_HOST:$APP_PORT/healthz" || true)"
    case "$out" in
      *'"db":true'*) echo "--- database OK: $out"; return 0;;
    esac
    sleep 2
  done
  echo "--- database FAILED (last: ${out:-no answer})"
  return 1
}

echo "--- start/reload pm2 $APP_NAME"
start_or_reload

if ! healthy || ! db_ok; then
  echo "!!! new release is not serving with a working database"
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    ln -sfn "$PREV" "$CURRENT"
    start_or_reload
    echo "==> rolled back to $PREV"
  fi
  exit 1
fi
echo "--- data dir: $(ls -1 "$APP_ROOT/data" 2>/dev/null | tr '\n' ' ')"

# ---------------------------------------------------------------------------
# Hourly database backup: VACUUM INTO, integrity check, gzip, 7-day retention.
# Installed outside releases so every release uses the same copy.
# ---------------------------------------------------------------------------
echo "--- backup: hourly VACUUM INTO, 7-day retention"
install -m 0755 "$APP_ROOT/incoming/backup.sh" "/usr/local/bin/$APP_NAME-backup.sh"
CRON_LINE="35 * * * * APP_ROOT=$APP_ROOT /usr/local/bin/$APP_NAME-backup.sh >> $APP_ROOT/logs/backup.log 2>&1"
{ crontab -l 2>/dev/null | grep -Fv "$APP_NAME-backup.sh" || true; echo "$CRON_LINE"; } | crontab -
echo "--- backup cron: $CRON_LINE"
if APP_ROOT="$APP_ROOT" "/usr/local/bin/$APP_NAME-backup.sh" >> "$APP_ROOT/logs/backup.log" 2>&1; then
  echo "--- first backup OK: $(tail -1 "$APP_ROOT/logs/backup.log")"
else
  echo "!!! backup script failed — see $APP_ROOT/logs/backup.log" >&2
fi

# ---------------------------------------------------------------------------
# Repoint the domain's Caddy block: OLD_APP_PORT -> APP_PORT. Idempotent.
# ---------------------------------------------------------------------------
echo "--- caddy: $DOMAIN -> host.docker.internal:$APP_PORT"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

docker ps --format '{{.Names}}' | grep -qx "$CADDY_CONTAINER" || {
  echo "!!! $CADDY_CONTAINER is not running — the site is up on the bridge but not reachable" >&2
  exit 1
}
# Current compose mounts a host Caddyfile read-only; older compose files
# embedded a heredoc that regenerates /etc/caddy/Caddyfile. Edit whichever is
# authoritative so the route also survives a container recreate.
if [ -f "$CADDY_FILE" ]; then
  CADDY_MODE=host
  cp "$CADDY_FILE" "$WORK/live"
  echo "--- using host Caddyfile $CADDY_FILE"
else
  CADDY_MODE=container
  docker exec "$CADDY_CONTAINER" cat /etc/caddy/Caddyfile > "$WORK/live"
  echo "--- using Caddyfile inside $CADDY_CONTAINER"
fi
cp "$WORK/live" "$WORK/live.bak"

python3 - "$WORK/live" "$DOMAIN" "$OLD_APP_PORT" "$APP_PORT" <<'PY'
import sys
path, domain, old, new = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
text = open(path, encoding="utf-8").read()
lines = text.splitlines(keepends=True)
done = found_new = False
depth = 0
for i, line in enumerate(lines):
    if not done and depth == 0 and domain in line and "{" in line and "reverse_proxy" not in line:
        depth = line.count("{") - line.count("}")
        continue
    if depth > 0:
        if f"host.docker.internal:{old}" in line:
            lines[i] = line.replace(f"host.docker.internal:{old}", f"host.docker.internal:{new}")
            done = True
        elif f"host.docker.internal:{new}" in line:
            found_new = True
        depth += line.count("{") - line.count("}")
        if depth <= 0:
            break
if not done:
    if found_new:
        print("--- live Caddyfile already points at", new)
        sys.exit(0)
    sys.exit(f"no route for {domain} on port {old} to replace — not guessing")
open(path, "w", encoding="utf-8").write("".join(lines))
print("--- live Caddyfile repointed", domain, "->", new)
PY

if ! cmp -s "$WORK/live" "$WORK/live.bak"; then
  if ! docker cp "$WORK/live" "$CADDY_CONTAINER:/tmp/Caddyfile.check" >/dev/null 2>&1 \
     || ! docker exec "$CADDY_CONTAINER" caddy validate --config /tmp/Caddyfile.check --adapter caddyfile >/dev/null 2>&1; then
    docker exec "$CADDY_CONTAINER" rm -f /tmp/Caddyfile.check >/dev/null 2>&1 || true
    echo "!!! Caddy validation failed — the live Caddyfile was left untouched" >&2
    exit 1
  fi
  docker exec "$CADDY_CONTAINER" rm -f /tmp/Caddyfile.check >/dev/null 2>&1 || true
  if [ "$CADDY_MODE" = "host" ]; then
    cp "$WORK/live" "$CADDY_FILE"
    chmod 644 "$CADDY_FILE"
  else
    docker cp "$WORK/live" "$CADDY_CONTAINER:/etc/caddy/Caddyfile"
  fi
  docker exec "$CADDY_CONTAINER" caddy reload --config /etc/caddy/Caddyfile
  echo "--- Caddy reloaded"
fi

# Older compose files regenerate the Caddyfile from a heredoc; current ones
# mount CADDY_FILE and need no second edit.
if [ -f "$CADDY_COMPOSE" ] && grep -qF "$DOMAIN" "$CADDY_COMPOSE"; then
  cp "$CADDY_COMPOSE" "$WORK/compose.bak"
  python3 - "$CADDY_COMPOSE" "$DOMAIN" "$OLD_APP_PORT" "$APP_PORT" <<'PY'
import sys
path, domain, old, new = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
text = open(path, encoding="utf-8").read()
lines = text.splitlines(keepends=True)
done = found_new = False
depth = 0
for i, line in enumerate(lines):
    if not done and depth == 0 and domain in line and "{" in line and "reverse_proxy" not in line:
        depth = line.count("{") - line.count("}")
        continue
    if depth > 0:
        if f"host.docker.internal:{old}" in line:
            lines[i] = line.replace(f"host.docker.internal:{old}", f"host.docker.internal:{new}")
            done = True
        elif f"host.docker.internal:{new}" in line:
            found_new = True
        depth += line.count("{") - line.count("}")
        if depth <= 0:
            break
if done:
    open(path, "w", encoding="utf-8").write("".join(lines))
    print("--- compose heredoc repointed", domain, "->", new)
elif found_new:
    print("--- compose heredoc already points at", new)
else:
    sys.exit(f"no {domain} route on port {old} in the compose heredoc — not guessing")
PY
  if ! docker compose -f "$CADDY_COMPOSE" config >/dev/null 2>&1; then
    cp "$WORK/compose.bak" "$CADDY_COMPOSE"
    echo "!!! compose file did not validate — restored it" >&2
    exit 1
  fi
else
  echo "--- compose has no $DOMAIN heredoc (it mounts $CADDY_FILE) — nothing else to update"
fi

# ---------------------------------------------------------------------------
# Retire the replaced app only now that the domain answers from this release.
# ---------------------------------------------------------------------------
if [ "$RETIRE_OLD_APP" = "1" ]; then
  if pm2 describe "$OLD_APP_NAME" >/dev/null 2>&1; then
    echo "--- stopping replaced app: pm2 $OLD_APP_NAME (files kept in its own root)"
    pm2 delete "$OLD_APP_NAME" >/dev/null
    pm2 save >/dev/null
  fi
  if crontab -l 2>/dev/null | grep -qF "$OLD_APP_NAME-backup.sh"; then
    { crontab -l 2>/dev/null | grep -Fv "$OLD_APP_NAME-backup.sh" || true; } | crontab -
    echo "--- removed $OLD_APP_NAME hourly backup cron"
  fi
else
  echo "--- leaving pm2 $OLD_APP_NAME and its backup cron alone (RETIRE_OLD_APP=0)"
fi

echo "--- pruning old releases (keeping $KEEP_RELEASES)"
ls -1dt "$APP_ROOT"/releases/*/ 2>/dev/null | tail -n "+$((KEEP_RELEASES + 1))" | while read -r old; do
  [ "$old" = "$PREV/" ] && continue
  rm -rf "$old"
done

rm -f "$SITE_TARBALL"
echo "==> deployed $REL"
echo "    bridge: http://$APP_BIND_HOST:$APP_PORT/  public: https://$DOMAIN/"
