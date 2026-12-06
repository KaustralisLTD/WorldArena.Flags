#!/usr/bin/env bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
server="root@157.230.11.51"
remote_dir="$(ssh "$server" 'mktemp -d /tmp/capital-store-pages.XXXXXXXX')"
scp "$project_dir/public/support.html" "$project_dir/public/privacy-policy.html" "$server:$remote_dir/"
ssh "$server" "set -eu; target='/var/www/capital.worldarena.games'; test -f \"\$target/index.html\"; backup=\"\$target/store-pages-backup-\$(date +%s)\"; mkdir -p \"\$backup\"; for name in support.html privacy-policy.html; do if test -f \"\$target/\$name\"; then cp -p \"\$target/\$name\" \"\$backup/\$name\"; fi; install -m 644 '$remote_dir/'\"\$name\" \"\$target/\$name\"; done; echo 'Capitals support and privacy pages installed. Other sites unchanged.'"
