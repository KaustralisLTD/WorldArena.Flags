#!/usr/bin/env python3
"""Install three pages + isolated assets. Preserve all other production app bundles."""
import pathlib,sys,subprocess,datetime,json,shutil,os,re
source=pathlib.Path(sys.argv[1]);root=pathlib.Path('/var/www/capital.worldarena.games').resolve()
config=subprocess.run(['nginx','-T'],capture_output=True,text=True,check=True).stdout
assert root == pathlib.Path('/var/www/capital.worldarena.games') and (root/'index.html').is_file()
assert 'server_name capital.worldarena.games;' in config and '/var/www/capital.worldarena.games;' in config
social='<script src="/worldarena-social-links.v2.js?v=20261107" defer data-worldarena-social="2"></script>'
nav='<script src="/worldarena-interior-navigation.v1.js?v=20261108-v1" defer></script>'
changes={}
for p in source.rglob('*'):
 if p.is_file():changes[root/p.relative_to(source)]=p.read_bytes()
for p in root.rglob('*.html'):
 if any(part.startswith('.') for part in p.relative_to(root).parts):continue
 old=changes.get(p,p.read_bytes()).decode()
 if '</body>' not in old:raise RuntimeError('Missing body: '+str(p))
 new=re.sub(r'<script\b[^>]*src="/worldarena-social-links\.v[12]\.js[^" ]*"[^>]*></script>','',old)
 new=re.sub(r'<script\b[^>]*src="/worldarena-interior-navigation\.v[12]\.js[^" ]*"[^>]*></script>','',new)
 new=new.replace('</body>',nav+'</body>')
 new=new.replace('</body>',social+'</body>')
 changes[p]=new.encode()
for p in changes:assert p.resolve().is_relative_to(root)
changes={p:v for p,v in changes.items() if not p.exists() or p.read_bytes()!=v}
backup=pathlib.Path('/var/backups')/('capital-interior-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'));backup.mkdir()
manifest=[]
for i,(p,data) in enumerate(changes.items()):
 saved=backup/str(i)
 if p.exists():shutil.copy2(p,saved)
 manifest.append({'path':str(p),'backup':str(saved) if saved.exists() else None})
(backup/'manifest.json').write_text(json.dumps(manifest,indent=2))
try:
 for p,data in sorted(changes.items(),key=lambda x:x[0].suffix=='.html'):
  p.parent.mkdir(parents=True,exist_ok=True);temp=p.with_name(p.name+'.interior-tmp');temp.write_bytes(data);temp.chmod(0o644);os.replace(temp,p)
except Exception:
 for item in manifest:
  p=pathlib.Path(item['path'])
  if item['backup']:shutil.copy2(item['backup'],p)
  elif p.exists():p.unlink()
 raise
print(json.dumps({'changed':len(changes),'backup':str(backup),'routes':['/settings/','/about/','/statistics/'],'assets':'/_wa-capital-interior-20261108-v1/_next/'}))
