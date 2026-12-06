#!/bin/bash
set -euo pipefail
umask 077
out="$(cd "$(dirname "$0")" && pwd)/flags-server-diagnostics.txt"
ssh root@157.230.11.51 'bash -s' > "$out" <<'REMOTE'
set -eu
pm2 jlist | node -e 'let d="";process.stdin.on("data",x=>d+=x);process.stdin.on("end",()=>{for(const p of JSON.parse(d)){if(["flags-api","duel-api"].includes(p.name))console.log(JSON.stringify({name:p.name,status:p.pm2_env.status,restarts:p.pm2_env.restart_time,cwd:p.pm2_env.pm_cwd,error:p.pm2_env.pm_err_log_path}));}})'
for name in flags-api duel-api; do
 pm2 logs "$name" --lines 100 --nostream 2>/dev/null | sed -E 's/(Bearer |token[=: ]+|password[=: ]+)[^ ,"]+/\1[redacted]/Ig' || true
done
curl -sS --max-time 10 -w '\nHTTP %{http_code}\n' 'http://127.0.0.1:3001/api/v1/duel/incoming-sync?userId=__route_health_check__' || true
REMOTE
printf 'Диагностика сохранена: %s\n' "$out"
