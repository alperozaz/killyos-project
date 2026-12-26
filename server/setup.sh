#!/usr/bin/env bash
# Puts Killyo's Project on a rented Ubuntu or Debian machine and keeps it running. Run it as root, from the game's folder:
#   bash server/setup.sh                     the address is made from the machine's own number
#   bash server/setup.sh play.example.com    or your own name, once it points at this machine
# Run it again with newer game files to update. The world and the passwords are kept in /var/lib/dead-idle.
set -euo pipefail
[ "$(id -u)" = 0 ] || { echo "Run this as root: sudo bash server/setup.sh"; exit 1; }
HERE=$(cd "$(dirname "$0")/.." && pwd) APP=/opt/dead-idle DATA=/var/lib/dead-idle
[ -f "$HERE/index.html" ] && [ -d "$HERE/map" ] || { echo "The game's files are not in $HERE"; exit 1; }

export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -yq nodejs caddy curl
node -e 'process.exit(+process.versions.node.split(".")[0] >= 18 ? 0 : 1)' || { echo "Node 18 or newer is needed. Ubuntu 24.04 and Debian 12 have it."; exit 1; }

NAME=${1:-$(cat "$DATA/address" 2>/dev/null || true)}
[ -n "$NAME" ] || { IP=$(curl -4fsS https://api.ipify.org); NAME="${IP//./-}.sslip.io"; }
[[ $NAME =~ ^[A-Za-z0-9.-]+$ ]] || { echo "That is not an address: $NAME"; exit 1; }

id dead-idle >/dev/null 2>&1 || useradd --system --home-dir "$DATA" --shell /usr/sbin/nologin dead-idle
install -d -o dead-idle -g dead-idle -m 700 "$DATA"
echo "$NAME" > "$DATA/address"
install -d "$APP"
if [ "$HERE" != "$APP" ]; then
  for d in src vendor map sfx server; do rm -rf "${APP:?}/$d"; [ -d "$HERE/$d" ] && cp -r "$HERE/$d" "$APP/$d"; done
  rm -rf "$APP/server/data"
  cp "$HERE/index.html" "$HERE/style.css" "$HERE/package.json" "$APP/"
fi
chown -R root:root "$APP"; chmod -R a+rX "$APP"

cat > /etc/systemd/system/dead-idle.service <<UNIT
[Unit]
Description=Killyo's Project, the shared world
After=network-online.target
Wants=network-online.target

[Service]
User=dead-idle
Environment=DEAD_IDLE_DATA=$DATA DEAD_IDLE_HOST=127.0.0.1 PORT=8080
ExecStart=/usr/bin/node $APP/server/server.mjs
Restart=always
RestartSec=3
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA

[Install]
WantedBy=multi-user.target
UNIT

# Caddy gets the certificate by itself, so that the link is https and the passwords are not sent in the open
SITE=/etc/caddy/dead-idle.caddy
printf '%s {\n\treverse_proxy 127.0.0.1:8080\n}\n' "$NAME" > "$SITE"
if ! grep -qs "import $SITE" /etc/caddy/Caddyfile; then
  if grep -qs '^:80 {' /etc/caddy/Caddyfile; then mv /etc/caddy/Caddyfile /etc/caddy/Caddyfile.before; fi
  echo "import $SITE" >> /etc/caddy/Caddyfile
fi

systemctl daemon-reload
systemctl enable -q dead-idle caddy
systemctl restart dead-idle caddy
for _ in $(seq 20); do curl -fsS http://127.0.0.1:8080/api/hello >/dev/null 2>&1 && break; sleep .5; done
curl -fsS http://127.0.0.1:8080/api/hello >/dev/null || { journalctl -u dead-idle -n 20 --no-pager; exit 1; }
echo
echo "Killyo's Project is running."
echo "The link for everybody:   https://$NAME"
node -e 'const c = JSON.parse(require("fs").readFileSync(process.argv[1])); console.log("Password for friends:     " + c.password + "\nYour own password:        " + c.owner)' "$DATA/config.json"
echo "The first visit can take a minute, while the certificate is made. Ports 80 and 443 have to be open."
