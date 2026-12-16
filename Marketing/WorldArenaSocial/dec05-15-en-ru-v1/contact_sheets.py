import json,subprocess,math
from datetime import datetime,timezone
from pathlib import Path
R=Path(__file__).resolve().parent
folder=R/'qa/contacts'/datetime.now(timezone.utc).strftime('run-%Y%m%dT%H%M%SZ');folder.mkdir(parents=True,exist_ok=True)
review=json.loads((R/'qa/visual-audit.json').read_text()) if (R/'qa/visual-audit.json').exists() else {}
rows=[]
for m in json.loads((R/'metadata.json').read_text()):
 report=R/'qa'/(m['id']+'-export.json')
 if not m.get('file') or not Path(m['file']).exists() or not report.exists():continue
 e=json.loads(report.read_text())
 if review.get(m['id'],{}).get('mp4_sha256')==e['sha256']:continue
 rows.append(m)
manifest=[]
for lang in ['en','ru']:
 selected=[m for m in rows if m['lang']==lang]
 for group in range(math.ceil(len(selected)/4)):
  batch=selected[group*4:group*4+4];frames=[]
  for m in batch:
   moments=[.5,m['beats'][2]['from_frame']/30+1,m['duration_seconds']-1]
   for index,t in enumerate(moments):
    out=folder/f"{m['id']}-{index}.jpg"
    subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-ss',str(t),'-i',m['file'],'-vf','scale=270:480','-frames:v','1',str(out)],check=True)
    frames.append(out)
  listing=folder/f'{lang}-{group+1:02}-frames.txt'
  listing.write_text(''.join("file '"+str(p.resolve()).replace("'","'\\''")+"'\n" for p in frames))
  sheet=folder/f'{lang}-{group+1:02}.jpg'
  subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-f','concat','-safe','0','-i',str(listing),'-vf',f'tile=3x{len(batch)}','-frames:v','1',str(sheet)],check=True)
  manifest.append({'sheet':str(sheet.resolve()),'ids':[m['id'] for m in batch],'columns':['hook','answer','closing'],'visually_inspected':False})
(folder/'manifest.json').write_text(json.dumps(manifest,indent=2));print('Contact sheets:',len(manifest),'videos:',len(rows))
(R/'qa/contacts/latest-manifest.json').write_text(json.dumps(manifest,indent=2))
