#!/usr/bin/env bash
# Deploys the "Stage with welcome" showcase (concept N) as a static site behind host nginx with HTTPS.
# Run ON THE VPS as root (or with sudo), from the folder that holds this script and site/index.html:
#     sudo bash deploy.sh
# Optional password protection:
#     sudo SITE_USER=pkm SITE_PASS='choose-a-password' bash deploy.sh
# Safe to run again: it only rewrites its own files.
set -euo pipefail

DOMAIN="${DOMAIN:-pkm.pretesting-infoteam.cloud}"
EMAIL="${EMAIL:-}"                       # for Let's Encrypt notices; empty = register without email
ROOT="/var/www/${DOMAIN}"
CONF="/etc/nginx/sites-available/${DOMAIN}.conf"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

[ "$(id -u)" -eq 0 ] || { echo "Run as root: sudo bash deploy.sh"; exit 1; }
[ -f "${HERE}/site/index.html" ] || { echo "site/index.html not found next to this script"; exit 1; }

# 1. DNS must already point here, otherwise the certificate step fails.
MYIP="$(curl -fsS4 https://api.ipify.org || true)"
DNSIP="$(getent ahostsv4 "${DOMAIN}" | awk 'NR==1{print $1}' || true)"
echo "Server IP: ${MYIP:-unknown} | ${DOMAIN} resolves to: ${DNSIP:-nothing}"
if [ -z "${DNSIP}" ] || { [ -n "${MYIP}" ] && [ "${MYIP}" != "${DNSIP}" ]; }; then
  echo "STOP: add an A record for ${DOMAIN} pointing to ${MYIP:-this server}, wait a few minutes, then run again."
  exit 1
fi

# 2. nginx on the host. If something else (for example a Docker proxy) owns port 80, stop and say so.
if ! command -v nginx >/dev/null 2>&1; then
  OWNER="$(ss -ltnpH 'sport = :80' 2>/dev/null | head -1 || true)"
  if [ -n "${OWNER}" ]; then
    echo "STOP: port 80 is already used and it is not host nginx:"; echo "  ${OWNER}"
    echo "Add this site to that proxy instead (static root: ${ROOT}). Nothing was changed."
    exit 1
  fi
  apt-get update -y && apt-get install -y nginx
fi
command -v certbot >/dev/null 2>&1 || { apt-get update -y && apt-get install -y certbot python3-certbot-nginx; }

# 3. Files
mkdir -p "${ROOT}"
install -m 644 "${HERE}/site/index.html" "${ROOT}/index.html"

# 4. Optional basic auth
AUTH=""
if [ -n "${SITE_USER:-}" ] && [ -n "${SITE_PASS:-}" ]; then
  printf '%s:%s\n' "${SITE_USER}" "$(openssl passwd -apr1 "${SITE_PASS}")" > "/etc/nginx/.htpasswd-${DOMAIN}"
  chmod 640 "/etc/nginx/.htpasswd-${DOMAIN}"; chgrp www-data "/etc/nginx/.htpasswd-${DOMAIN}" 2>/dev/null || true
  AUTH="auth_basic \"Prototype\"; auth_basic_user_file /etc/nginx/.htpasswd-${DOMAIN};"
  echo "Password protection: ON (user ${SITE_USER})"
else
  echo "Password protection: OFF (set SITE_USER and SITE_PASS to turn it on)"
fi

# 5. Server block (HTTP first; certbot adds HTTPS and the redirect)
if [ ! -f "${CONF}" ] || ! grep -q "managed by Certbot" "${CONF}"; then
cat > "${CONF}" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${DOMAIN};
    root ${ROOT};
    index index.html;
    add_header X-Robots-Tag "noindex, nofollow" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    gzip on;
    gzip_types text/html text/css application/javascript image/svg+xml;
    location / {
        ${AUTH}
        try_files \$uri /index.html;
        add_header Cache-Control "no-cache" always;
        add_header X-Robots-Tag "noindex, nofollow" always;
    }
}
NGINX
else
  # Certificate already installed: only refresh the auth line, keep certbot's edits.
  sed -i '/auth_basic/d' "${CONF}"
  [ -n "${AUTH}" ] && sed -i "s|try_files \$uri /index.html;|${AUTH}\n        try_files \$uri /index.html;|" "${CONF}"
fi
ln -sf "${CONF}" "/etc/nginx/sites-enabled/${DOMAIN}.conf"
nginx -t
systemctl reload nginx

# 6. HTTPS
if [ -n "${EMAIL}" ]; then MAILARG=(-m "${EMAIL}"); else MAILARG=(--register-unsafely-without-email); fi
certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --redirect "${MAILARG[@]}"
systemctl reload nginx

# 7. Check
CODE="$(curl -s -o /dev/null -w '%{http_code}' "https://${DOMAIN}/" || true)"
echo "https://${DOMAIN}/ answered HTTP ${CODE} (200 = open, 401 = asks for the password)"
