#!/bin/bash
# Gives an app its own user on the droplet, so no other site can read its secrets or data (docs/app-users.md).
# Run as root via sudo, after setup-server.sh. Safe to re-run.
#   sudo bash add-app-user.sh <app> '<public half of the app's CI deploy key>'
set -euo pipefail
cd /
APP=${1:?app name}
PUBKEY=${2:?public key}
[[ "$APP" =~ ^[a-z][a-z0-9-]*$ ]] || { echo "Bad app name: $APP" >&2; exit 1; }
[[ "$PUBKEY" =~ ^ssh-ed25519\ [A-Za-z0-9+/=]+(\ .*)?$ ]] || { echo "Not an ed25519 public key" >&2; exit 1; }
case "$APP" in root|deploy|admin|claude|ubuntu|vhosts|www-data) echo "$APP is taken" >&2; exit 1 ;; esac
KEY_LINE="no-agent-forwarding,no-port-forwarding,no-X11-forwarding,no-pty $PUBKEY"

# make_user <user>: no password, a closed home, and this key may log in
make_user() {
  id "$1" >/dev/null 2>&1 || adduser --disabled-password --gecos "" "$1" >/dev/null
  chmod 750 "/home/$1"
  install -d -m 700 -o "$1" -g "$1" "/home/$1/.ssh"
  local keys="/home/$1/.ssh/authorized_keys"
  [ -f "$keys" ] || install -m 600 -o "$1" -g "$1" /dev/null "$keys"
  grep -qxF "$KEY_LINE" "$keys" || echo "$KEY_LINE" >> "$keys"
}

echo "== $APP: user, secrets, folder"
make_user "$APP"
install -d -m 700 -o "$APP" -g "$APP" "/home/$APP/secrets" "/home/$APP/tmp"
# Its own temp folder: /tmp is shared. First line, because .bashrc stops early for the commands CI runs.
grep -q '^export TMPDIR=' "/home/$APP/.bashrc" || sed -i '1i export TMPDIR="$HOME/tmp"' "/home/$APP/.bashrc"
# Closed to the other sites. nginx can't read it either: `chmod 755` if nginx serves files from it itself.
[ -d "/var/www/$APP" ] || install -d -m 750 -o "$APP" -g "$APP" "/var/www/$APP"

echo "== vhosts: the nginx files, and the only CI user that reloads nginx"
make_user vhosts
echo 'vhosts ALL=(root) NOPASSWD: /usr/sbin/nginx -t, /usr/bin/systemctl reload nginx' > /etc/sudoers.d/.vhosts.new
visudo -cf /etc/sudoers.d/.vhosts.new >/dev/null
chmod 440 /etc/sudoers.d/.vhosts.new && mv /etc/sudoers.d/.vhosts.new /etc/sudoers.d/vhosts
VHOST="/etc/nginx/sites-available/$APP"
[ -f "$VHOST" ] || install -m 644 /dev/null "$VHOST"
chown vhosts:vhosts "$VHOST"
ln -sfn "$VHOST" "/etc/nginx/sites-enabled/$APP"
nginx -t

echo "== sshd: both may log in (AllowUsers lines add up)"
echo "AllowUsers $APP vhosts" > "/etc/ssh/sshd_config.d/20-$APP.conf"
sshd -t || { rm "/etc/ssh/sshd_config.d/20-$APP.conf"; exit 1; }
systemctl reload ssh

echo "== PM2 for $APP, started at boot"
if ! systemctl is-active -q "pm2-$APP"; then
  pm2 startup systemd -u "$APP" --hp "/home/$APP" >/dev/null
  install -d "/etc/systemd/system/pm2-$APP.service.d"
  printf '[Service]\nEnvironment=TMPDIR=/home/%s/tmp\n' "$APP" > "/etc/systemd/system/pm2-$APP.service.d/tmp.conf"
  systemctl daemon-reload
  # An empty list to start from, then the daemon under systemd
  [ -f "/home/$APP/.pm2/dump.pm2" ] || sudo -iu "$APP" pm2 save --force >/dev/null
  sudo -iu "$APP" pm2 kill >/dev/null
  systemctl enable -q "pm2-$APP"
  systemctl start "pm2-$APP"
fi
systemctl is-active "pm2-$APP"
echo "== done: $APP"
