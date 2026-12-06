#!/usr/bin/env python3
"""Add Instagram links to existing static sites; no nginx/API changes."""
import datetime,hashlib,json,pathlib,re,shutil,subprocess,sys
DOMAINS=('worldarena.games','flags.worldarena.games','capital.worldarena.games')
config=subprocess.run(['nginx','-T'],capture_output=True,text=True,check=True).stdout
blocks=[]
for match in re.finditer(r'\bserver\s*\{',config):
 depth=1; end=match.end()
 while end<len(config) and depth:
  depth+=(config[end]=='{')-(config[end]=='}');end+=1
 block=config[match.end():end-1]; names=' '.join(re.findall(r'\bserver_name\s+([^;]+);',block)).split(); depth=0;top=[]
 for char in block:
  if char=='{':depth+=1
  elif char=='}':depth-=1
  elif depth==0:top.append(char)
 roots=re.findall(r'\broot\s+([^;]+);',''.join(top))
 blocks.append((names,[pathlib.Path(x.strip().strip('\"\'')) for x in roots]))
validated=[]
for domain in DOMAINS:
 roots={p for names,paths in blocks if domain in names for p in paths}
 if len(roots)!=1:raise SystemExit('No unique static root for '+domain+'; no files changed.')
 root=roots.pop()
 if not root.is_absolute() or '$' in str(root) or root==pathlib.Path('/') or not (root/'index.html').is_file():raise SystemExit('Unexpected static root for '+domain+'; no files changed.')
 for names,paths in blocks:
  if root in paths and any(name not in (domain,'www.'+domain) for name in names):raise SystemExit('Shared root for '+domain+'; no files changed.')
 validated.append((domain,root.resolve()))
asset=pathlib.Path(sys.argv[1]).read_bytes(); marker='<script src="/worldarena-social-links.v1.js" defer data-worldarena-social="1"></script>'
backup=pathlib.Path('/var/backups')/('worldarena-social-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'));backup.mkdir(parents=True)
manifest=[]
for domain,root in validated:
 for relative in ('worldarena-social-links.v1.js','index.html','about/index.html','explore/index.html','game/index.html','settings/index.html','statistics/index.html','leaderboard/index.html','landing-preview/index.html'):
  dest=(root/relative).resolve()
  if not dest.is_relative_to(root):raise SystemExit('Unsafe target')
  if relative.endswith('.html'):
   if not dest.exists():continue
   old=dest.read_text()
   if 'data-worldarena-social="1"' in old:continue
   if '</body>' not in old:raise SystemExit('Missing body in '+str(dest))
   new=old.replace('</body>',marker+'</body>').encode()
  else:new=asset
  if dest.exists() and dest.read_bytes()==new:continue
  existed=dest.exists()
  if existed:
   saved=backup/domain/relative;saved.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(dest,saved)
  dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(new);dest.chmod(0o644)
  manifest.append({'domain':domain,'path':str(dest),'previouslyExisted':existed,'sha256':hashlib.sha256(new).hexdigest()})
(backup/'manifest.json').write_text(json.dumps(manifest,indent=2))
print('Social links installed on:',', '.join(DOMAINS));print('Backup:',backup);print('No API, email, database or nginx changes.')
