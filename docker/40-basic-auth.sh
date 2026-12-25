#!/bin/sh
# Turns on HTTP basic auth when SITE_USER and SITE_PASS are set; otherwise the site is open.
set -e
if [ -n "${SITE_USER:-}" ] && [ -n "${SITE_PASS:-}" ]; then
  printf '%s:%s\n' "$SITE_USER" "$(openssl passwd -apr1 "$SITE_PASS")" > /etc/nginx/.htpasswd
  printf 'auth_basic "Prototype";\nauth_basic_user_file /etc/nginx/.htpasswd;\n' > /etc/nginx/auth.inc
  echo "basic auth: on (user $SITE_USER)"
else
  : > /etc/nginx/auth.inc
  echo "basic auth: off"
fi
