from pathlib import Path
import json,os,sys,datetime
p=Path(__file__).parent;f=p/'youtube-publications.json';data=json.loads(f.read_text()) if f.exists() else {'records':[]};id,status,url=sys.argv[1:4];r=next((r for r in data['records'] if r['id']==id),None)
if r is None:
 m=next(m for m in json.loads((p/'metadata.json').read_text()) if m['id']==id);r={k:m[k] for k in ['id','version_id','source_id','lang','channel_id','title','file']};data['records'].append(r)
r.update(status=status,url=url,updated_at=datetime.datetime.now(datetime.timezone.utc).isoformat())
if len(sys.argv)>4:r.update(json.loads(sys.argv[4]))
if status.endswith('_verified'):r['verified_at']=r['updated_at']
t=f.with_suffix('.json.tmp');t.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n');os.replace(t,f);print(id,status,url)
inv=p.parent/'content-routing-inventory.json';inventory=json.loads(inv.read_text())
for result in data['records']:
 row=next(r for r in inventory['records'] if r['source_id']==result['source_id']);row['destination_url']=result['url'];row['destination_status']=result['status'];row['destination_channel_id']=result['channel_id']
t=inv.with_suffix('.json.tmp');t.write_text(json.dumps(inventory,ensure_ascii=False,indent=2)+'\n');os.replace(t,inv)
verified=[r for r in data['records'] if r['status'] in ['published_verified','scheduled_verified']]
summary=f"LANGUAGE LAUNCH 16 Nov 2026: {len(verified)}/12 verified; "+', '.join(f"{lang.upper()} {sum(r['lang']==lang for r in verified)}/3" for lang in ['en','ru','uk','es'])+'. Existing channel archive/schedules preserved. Journal: youtube-language-split/launch-v1/youtube-publications.json.\n'
(p/'PUBLICATION-RESULT.txt').write_text(summary)
g=p.parent.parent/'PUBLICATION-STATUS.txt';old=g.read_text();lines=old.splitlines(keepends=True)
if lines and lines[0].startswith('LANGUAGE LAUNCH 16 Nov 2026:'):lines=lines[1:]
t=g.with_suffix('.txt.tmp');t.write_text(summary+''.join(lines));os.replace(t,g)
