from pathlib import Path
import json,time,subprocess,os,datetime
R=Path(__file__).resolve().parent
start=time.time()
while len(list((R/'qa').glob('*-export.json')))<84:
 reports=list((R/'qa').glob('*-export.json'))
 if time.time()-start>3600:raise SystemExit('Primary export timeout; inspect before resuming')
 if reports and time.time()-max(p.stat().st_mtime for p in reports)>300:raise SystemExit('Primary export has no new result for5min; inspect before resuming')
 time.sleep(10)
print('PRIMARY_COMPLETE84',flush=True)
required=json.loads((R/'qa/reexport-required.json').read_text())
archive=R/'archive/final-corrections';archive.mkdir(exist_ok=True)
for ident in required:
 for directory,suffix in [('mp4','.mp4'),('qa','-export.json')]:
  p=R/directory/(ident+suffix);dst=archive/p.name
  if p.exists() and not dst.exists():p.rename(dst)
env={**os.environ,'ONLY_IDS':','.join(required)}
subprocess.run(['node',str(R/'render.cjs')],env=env,check=True)
for topic in ['Neighbours','Longitude']:
 subprocess.run(['node',str(R/'stills.cjs')],env={**os.environ,'ONLY_TOPIC':topic},check=True)
rows={x['id']:x for x in json.loads((R/'metadata.json').read_text())}
for ident in required:
 report=json.loads((R/'qa'/(ident+'-export.json')).read_text());assert abs(report['duration']-rows[ident]['duration_seconds'])<.08
(R/'qa/final-corrections.json').write_text(json.dumps({'verified_at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'reexported_ids':list(required),'reason':required},indent=2));(R/'qa/reexport-required.json').write_text('{}')
subprocess.run(['node',str(R/'contact.cjs')],check=True)
subprocess.run(['python3',str(R/'build_preview.py')],check=True)
print('FINAL_EXPORTS_COMPLETE84',flush=True)
