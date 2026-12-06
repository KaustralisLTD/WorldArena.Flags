#!/usr/bin/env bash
set -euo pipefail
project_dir="$(cd "$(dirname "$0")" && pwd)"
server="root@157.230.11.51"
archive="$project_dir/../artifacts/capital-worldarena-static.tar.gz"
[[ -f "$archive" ]] || { echo 'Не найден архив готового сайта'; exit 1; }
# A unique temporary directory avoids overwriting other uploads.
remote_dir="$(ssh "$server" 'mktemp -d /tmp/capital-site.XXXXXXXX')"
scp "$archive" "$project_dir/deployment/install-capital.py" "$server:$remote_dir/"
ssh "$server" "python3 '$remote_dir/install-capital.py' '$remote_dir/capital-worldarena-static.tar.gz'"
