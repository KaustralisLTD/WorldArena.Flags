#!/usr/bin/env bash
set -euo pipefail
task_dir="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$task_dir/deployment"
COPYFILE_DISABLE=1 tar --no-xattrs -czf "$task_dir/deployment/worldarena-hub.tar.gz" -C "$task_dir/public" .
scp "$task_dir/deployment/worldarena-hub.tar.gz" "$task_dir/install-worldarena.py" root@157.230.11.51:/tmp/
ssh root@157.230.11.51 'python3 /tmp/install-worldarena.py /tmp/worldarena-hub.tar.gz'
