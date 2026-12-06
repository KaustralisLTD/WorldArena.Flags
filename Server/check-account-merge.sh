#!/bin/bash
set -euo pipefail
umask 077
out="$(cd "$(dirname "$0")" && pwd)/account-merge-diagnostics.txt"
ssh root@157.230.11.51 'node' > "$out" <<'JS'
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const apps=JSON.parse(cp.execFileSync('pm2',['jlist'],{encoding:'utf8'}));
const matches=apps.filter(p=>['flags-api','duel-api'].includes(p.name));
if(matches.length!==1)throw Error('Expected exactly one Flags process');
const app=matches[0],dir=app.pm2_env.pm_cwd;
if(!dir.toLowerCase().includes('flags')||dir.toLowerCase().includes('capitals'))throw Error('Unexpected server directory');
const code=fs.readFileSync(path.join(dir,'db.js'),'utf8');
console.log('Checked at:',new Date().toISOString());
console.log('Process:',app.name,app.pm2_env.status);
console.log('db.js SHA256:',crypto.createHash('sha256').update(code).digest('hex'));
console.log('Friendship union fix:',code.includes('INSERT OR IGNORE INTO friendships'));
const Database=require(path.join(dir,'node_modules/better-sqlite3'));
const dbFile=app.pm2_env.DUEL_DB_PATH||path.join(dir,'data/duel.db');
const db=new Database(dbFile,{readonly:true,fileMustExist:true});
try{
 const names=db.prepare('SELECT username FROM users').all().filter(r=>r.username.normalize('NFC').toLowerCase()==='sspilberg').map(r=>r.username);
 console.log('Matching profiles:',JSON.stringify(names));
 const quote=n=>'"'+n.replace(/"/g,'""')+'"';
 for(const {name} of db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all()){
  for(const fk of db.prepare('PRAGMA foreign_key_list('+quote(name)+')').all().filter(f=>f.table==='users'&&f.to==='username')){
   const counts=names.map(username=>({username,count:db.prepare('SELECT count(*) AS n FROM '+quote(name)+' WHERE '+quote(fk.from)+'=?').get(username).n}));
   if(counts.some(r=>r.count))console.log(name+'.'+fk.from,JSON.stringify(counts));
  }
 }
 console.log('Foreign key violations:',db.pragma('foreign_key_check').length);
}finally{db.close()}
const log=app.pm2_env.pm_err_log_path;
if(log&&fs.existsSync(log)){
 const lines=fs.readFileSync(log,'utf8').split('\n').filter(l=>/mergeDuplicateUsers|Account merge deferred|UNIQUE constraint failed: friendships/.test(l));
 console.log('Recent merge log lines (may include older runs):');
 console.log(lines.slice(-12).join('\n'));
}
JS
printf 'Проверка сохранена: %s\n' "$out"
