#!/usr/bin/env python3
"""Narrow, backed-up install on the Flags site; does not rebuild unrelated changes."""
import datetime,json,os,pathlib,shutil,subprocess,sys
root=pathlib.Path('/var/www/flags-world/out').resolve()
profile=pathlib.Path('/root/WorldArena.Flags/Server/profile-page.js')
asset=pathlib.Path(sys.argv[1]).read_bytes()
marker='<script src="/worldarena-app-banner.v1.js?v=20261107" defer data-wa-app-banner="1"></script>'
if not root.is_relative_to(pathlib.Path('/var/www/flags-world')):raise SystemExit('Unexpected resolved root')
if not (root/'index.html').is_file():raise SystemExit('Flags root missing')
config=subprocess.run(['nginx','-T'],capture_output=True,text=True,check=True).stdout
if 'server_name flags.worldarena.games;' not in config or '/var/www/flags-world/out;' not in config:raise SystemExit('Unexpected site configuration')
changes=[(root/'worldarena-app-banner.v1.js',asset)]
for p in root.rglob('*.html'):
 if p.is_symlink() or not p.resolve().is_relative_to(root):raise SystemExit('Unexpected symlink: '+str(p))
 old=p.read_text()
 if 'worldarena-app-banner.v1.js' in old:continue
 if '</body>' not in old:raise SystemExit('No body: '+str(p))
 changes.append((p,old.replace('</body>',marker+'</body>').encode()))
profile_changed=False
if not profile.is_file():raise SystemExit('Profile template missing')
old=profile.read_text()
if 'worldarena-app-banner.v1.js' not in old:
 if old.count('</body></html>')!=1:raise SystemExit('Unexpected profile template')
 changed=old.replace('</body></html>',marker+'</body></html>')
 check=pathlib.Path('/tmp/flags-profile-banner-check.js');check.write_text(changed)
 subprocess.run(['node','--check',str(check)],check=True)
 changes.append((profile,changed.encode()));profile_changed=True
changes=[(p,data) for p,data in changes if not p.exists() or p.read_bytes()!=data]
backup=pathlib.Path('/var/backups')/('flags-app-banner-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
backup.mkdir(parents=True,exist_ok=False)
manifest=[]
for i,(p,data) in enumerate(changes):
 saved=backup/str(i)
 if p.exists():shutil.copy2(p,saved)
 manifest.append({'path':str(p),'backup':str(saved) if saved.exists() else None})
(backup/'manifest.json').write_text(json.dumps(manifest,indent=2))
try:
 for p,data in changes:
  temp=p.with_name(p.name+'.app-banner-tmp');temp.write_bytes(data);temp.chmod(p.stat().st_mode & 0o777 if p.exists() else 0o644);os.replace(temp,p)
 if profile_changed:subprocess.run(['pm2','reload','flags-api'],check=True,stdout=subprocess.DEVNULL)
except Exception:
 for item in manifest:
  p=pathlib.Path(item['path'])
  if item['backup']:shutil.copy2(item['backup'],p)
  elif p.exists():p.unlink()
 if profile_changed:subprocess.run(['pm2','reload','flags-api'],stdout=subprocess.DEVNULL)
 raise
print(json.dumps({'files_changed':len(changes),'html_pages':sum(str(p).endswith('.html') for p,_ in changes),'profile_updated':profile_changed,'backup':str(backup)}))
