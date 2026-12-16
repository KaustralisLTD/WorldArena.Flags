from pathlib import Path
import json,shutil
R=Path(__file__).resolve().parent
meta=json.loads((R/'metadata.json').read_text())
if not all(m.get('sha256') for m in meta):raise RuntimeError('Wait for active export to finish before revising metadata')
revs={x['id']:x for x in json.loads((R/'voice-revision.json').read_text()) if x['id'].endswith('UK') or x['id']=='DiscoveryVoiceBledRU'}
assert len(revs)==6
archive=R/'mp4'/'voice-revision-1';archive.mkdir(exist_ok=True)
for m in meta:
 if m['id'] not in revs:continue
 f=Path(m['file']);target=archive/f.name
 if not target.exists():shutil.move(str(f),str(target))
 m['previous_export']={'file':str(target),'sha256':m.get('sha256'),'voice_revision':1,'do_not_upload':True,'reason':'Superseded after pronunciation QA'}
 m.update(revs[m['id']]);m.pop('sha256',None);m.pop('exported_at',None);m['status']='voice_revised_pending_export'
 if m['lang']=='ru':
  m['attribution']=m['attribution'].replace('Piper denis','Piper dmitri')
  m['description']=m['description'].replace('Piper denis','Piper dmitri')
 assert 600<=m['duration_frames']<=900
t=R/'metadata.json.tmp';t.write_text(json.dumps(meta,ensure_ascii=False,indent=2));t.replace(R/'metadata.json')
print('Six improved voice tracks applied; stronger original takes retained elsewhere; previous exports preserved')
