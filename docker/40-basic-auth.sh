#!/bin/sh
# Turns on HTTP basic auth when SITE_USER and SITE_PASS are set; otherwise the site is open.
# Never stops the container: on any problem it leaves the site open and says so in the log.
AUTH=/etc/nginx/auth.inc
: > "$AUTH" 2>/dev/null || { echo "basic auth: cannot write $AUTH, site stays open"; exit 0; }
if [ -n "${SITE_USER:-}" ] && [ -n "${SITE_PASS:-}" ]; then
  printf '%s:{PLAIN}%s\n' "$SITE_USER" "$SITE_PASS" > /etc/nginx/.htpasswd
  printf 'auth_basic "Prototype";\nauth_basic_user_file /etc/nginx/.htpasswd;\n' > "$AUTH"
  echo "basic auth: on (user $SITE_USER)"
else
  echo "basic auth: off"
fi
exit 0
