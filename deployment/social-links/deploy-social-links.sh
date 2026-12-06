#!/usr/bin/env bash
set -euo pipefail
task_dir="$(cd "$(dirname "$0")" && pwd)"
server='root@157.230.11.51'
remote_dir="$(ssh "$server" 'mktemp -d /tmp/worldarena-social.XXXXXXXX')"
scp "$task_dir/install-social-links.py" "$task_dir/worldarena-social-links.v1.js" "$server:$remote_dir/"
ssh "$server" "python3 '$remote_dir/install-social-links.py' '$remote_dir/worldarena-social-links.v1.js'"
