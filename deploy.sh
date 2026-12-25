#!/usr/bin/env bash
# Deploys the showcase on a VPS the same way as taxnews: a container on a loopback port, nginx on the host in front
# of it, certificate from certbot. Run ON THE VPS as root, from the repository checkout:
#     sudo bash deploy.sh
# Settings are read from .env next to docker-compose.yml (see .env.example) or from the environment:
#     DOMAIN (default pkm.pretesting-infoteam.cloud), HOST_PORT (default 8091), SITE_USER / SITE_PASS, EMAIL
# Safe to run again: it rebuilds the image and only rewrites its own nginx file.
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${HERE}"
[ -f .env ] && { set -a; . ./.env; set +a; }
DOMAIN="${DOMAIN:-pkm.pretesting-infoteam.cloud}"
HOST_PORT="${HOST_PORT:-8091}"
EMAIL="${EMAIL:-}"
CONF="/etc/nginx/sites-available/${DOMAIN}.conf"

[ "$(id -u)" -eq 0 ] || { echo "Run as root: sudo bash deploy.sh"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "STOP: docker is not installed."; exit 1; }

# 1. DNS must already point here, otherwise the certificate step fails.
MYIP="$(curl -fsS4 https://api.ipify.org || true)"
DNSIP="$(getent ahostsv4 "${DOMAIN}" | awk 'NR==1{print $1}' || true)"
echo "Server IP: ${MYIP:-unknown} | ${DOMAIN} resolves to: ${DNSIP:-nothing}"
if [ -z "${DNSIP}" ] || { [ -n "${MYIP}" ] && [ "${MYIP}" != "${DNSIP}" ]; }; then
  echo "STOP: add an A record for ${DOMAIN} pointing to ${MYIP:-this server}, wait a few minutes, then run again."
  exit 1
fi

# 2. The port must be free, or already ours.
if ss -ltnH "sport = :${HOST_PORT}" 2>/dev/null | grep -q . && ! docker compose ps -q web 2>/dev/null | grep -q .; then
  echo "STOP: port ${HOST_PORT} is in use by something else. Set HOST_PORT in .env to a free port and run again."
  exit 1
fi

# 3. Container
export HOST_PORT
docker compose up -d --force-recreate
for i in $(seq 1 20); do curl -fsS "http://127.0.0.1:${HOST_PORT}/healthz" >/dev/null 2>&1 && break; sleep 1; done
curl -fsS "http://127.0.0.1:${HOST_PORT}/healthz" >/dev/null || { echo "STOP: the container does not answer on 127.0.0.1:${HOST_PORT}."; docker compose logs --tail 30 web; exit 1; }
echo "Container is up on 127.0.0.1:${HOST_PORT}"

# 4. Host nginx in front (skipped if this server has no host nginx, e.g. when Coolify or Traefik owns 80/443).
if ! command -v nginx >/dev/null 2>&1; then
  echo "No nginx on the host. Point your proxy (Coolify, Traefik, Caddy) for ${DOMAIN} at http://127.0.0.1:${HOST_PORT} and you are done."
  exit 0
fi
if [ ! -f "${CONF}" ] || ! grep -q "managed by Certbot" "${CONF}"; then
  sed -e "s/__DOMAIN__/${DOMAIN}/g" -e "s/__PORT__/${HOST_PORT}/g" deploy/nginx/pkm.conf > "${CONF}"
else
  sed -i -E "s#proxy_pass http://127\.0\.0\.1:[0-9]+;#proxy_pass http://127.0.0.1:${HOST_PORT};#" "${CONF}"
fi
ln -sf "${CONF}" "/etc/nginx/sites-enabled/${DOMAIN}.conf"
nginx -t
systemctl reload nginx

# 5. HTTPS
command -v certbot >/dev/null 2>&1 || { apt-get update -y && apt-get install -y certbot python3-certbot-nginx; }
if [ -n "${EMAIL}" ]; then MAILARG=(-m "${EMAIL}"); else MAILARG=(--register-unsafely-without-email); fi
certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --redirect "${MAILARG[@]}"
systemctl reload nginx

# 6. Check
CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://${DOMAIN}/" || true)"
echo "https://${DOMAIN}/ answered HTTP ${CODE} (200 = open, 401 = asks for the password)"
