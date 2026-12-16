import json,copy,hashlib
from pathlib import Path
from datetime import datetime,timezone
from produce_batch import R,save
b=R.parent
stamp=datetime.now(timezone.utc).isoformat()
rows=json.loads((R/'metadata.json').read_text());assert len(rows)==20
reviewed=json.loads((R/'visual-review.json').read_text())['ids'];assert len(set(reviewed))==20
source={m['id']:m for m in json.loads((b/'metadata.json').read_text())}
for m in rows:
 if m['id']=='DiscoveryCedarBorderUK':
  f=R/'DiscoveryCedarBorderUK.mp4';q=json.loads((R/'pilot-final-qa.json').read_text());m['file']=str(f);m['sha256']=hashlib.sha256(f.read_bytes()).hexdigest()
 else:
  q=json.loads((R/'qa'/(m['id']+'-export.json')).read_text());l=json.loads((R/'qa'/(m['id']+'-loudness.json')).read_text());assert float(l['input_tp'])<0 and -20<float(l['input_i'])<-13
  m['file']=q['file'];m['sha256']=q['sha256'];assert hashlib.sha256(Path(q['file']).read_bytes()).hexdigest()==q['sha256']
 original=source[m.get('source_id',m['id'].replace('DiscoveryCedar','DiscoveryVoice'))]
 m['source_id']=original['id'];m['version_id']='discovery-cedar-v2/'+m['id'];m['status']='exported_verified';m['ready_to_publish']=True;m['production_verified_at']=stamp
 m['description']=m.get('description','').replace(original['attribution'],m['attribution'])
 m['publication_guard']='Only unconfirmed original placement; never duplicate confirmed original version'
assert len(set(x['sha256'] for x in rows))==20
save(R/'metadata.json',rows)
revised={m['source_id']:m for m in rows};updated={};preserved={}
backup=R/'pre-routing-journals';backup.mkdir(exist_ok=True)
for platform in ['instagram','facebook','tiktok','youtube']:
 p=b/(platform+'-publications.json');d=json.loads(p.read_text());before=copy.deepcopy(d)
 if not (backup/p.name).exists():save(backup/p.name,d)
 n=0;protected=0
 for x in d['items']:
  if x.get('url') or x.get('status') in ['scheduled_verified','published_verified','existing_native_keep_no_duplicate']:
   protected+=1;continue
  m=revised[x['id']];old=source[x['id']]
  x.setdefault('previous_media',{'file':x['file'],'version_id':x.get('version_id'),'sha256':x.get('sha256',x.get('export_sha256'))})
  x.update(file=m['file'],version_id=m['version_id'],voice='cedar',voice_revision=3,production_verified_at=stamp,native_audit_required=True)
  if 'export_sha256' in x:x['export_sha256']=m['sha256']
  else:x['sha256']=m['sha256']
  if 'caption' in x:x['caption']=x['caption'].replace(old['attribution'],m['attribution'])
  if platform=='youtube':x['description']=m['description'];x['metadata_override']=str(R/'metadata.json')
  assert 'Piper' not in x.get('caption','')
  n+=1
 for old,new in zip(before['items'],d['items']):
  if old.get('url') or old.get('status') in ['scheduled_verified','published_verified','existing_native_keep_no_duplicate']:assert old==new
 d['updated_at']=stamp;save(p,d);updated[platform]=n;preserved[platform]=protected
save(R/'routing-audit.json',{'updated_at':stamp,'ready':20,'updated_unconfirmed_placements':updated,'preserved_confirmed_placements':preserved})
hold={'status':'cedar_revision_ready_native_audit_required','updated_at':stamp,'pilot_approved_by_user':True,'remaining19_authorized':True,'old_voice_uploads_forbidden':True,'cedar_metadata':str(R/'metadata.json'),'existing_posts_and_schedules_preserved':True}
save(b/'voice-quality-hold.json',hold)
p=b/'cross-platform-progress.json';d=json.loads(p.read_text());d['publication_hold']=hold;d['updated_at']=stamp;save(p,d)
print(json.dumps({'ready':20,'updated':updated,'preserved':preserved}),flush=True)
