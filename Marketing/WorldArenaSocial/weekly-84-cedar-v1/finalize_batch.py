from pathlib import Path
from datetime import datetime,timezone
from collections import Counter
import json,hashlib,re
R=Path(__file__).resolve().parent
stamp=datetime.now(timezone.utc).isoformat()
def save(p,d):
 t=p.with_suffix(p.suffix+'.tmp');t.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');t.replace(p)
assert json.loads((R/'qa/reexport-required.json').read_text())=={},'Final corrections outstanding'
meta=json.loads((R/'metadata.json').read_text());assert len(meta)==84
levels={x['id']:x for x in json.loads((R/'qa/audio-level-audit.json').read_text())}
items=[];hashes=set()
for m in meta:
 ident=m['id'];report=json.loads((R/'qa'/(ident+'-export.json')).read_text());p=Path(m['file']);digest=hashlib.sha256(p.read_bytes()).hexdigest();assert digest==report['sha256'];assert digest not in hashes;hashes.add(digest)
 assert report['width']==1080 and report['height']==1920 and report['audio_codec']=='aac' and 20<=report['duration']<=30
 assert abs(report['duration']-m['duration_seconds'])<.08,(ident,report['duration'],m['duration_seconds'])
 level=levels[ident];assert level['passed'];assert hashlib.sha256((R/'render-assets'/m['mixed_audio']).read_bytes()).hexdigest()==level['mixed_audio_sha256']
 frames=[20,m['beats'][2]['from_frame']+20,m['beats'][3]['from_frame']+30,m['duration_frames']-45]
 assert all((R/'qa'/(ident+'-'+str(f)+'.png')).exists() for f in frames)
 m.update(sha256=digest,ready_to_publish=True,status='ready_for_native_queue_audit',quality_verified_at=stamp,voice_type='synthetic_cedar',publication_status='not_uploaded')
 m['speech_qa']['review_note']='Independent ASR and source-script reconciliation; silent CTA is separate from spoken captions. Human listening not claimed.'
 items.append({'id':ident,'lang':m['lang'],'file':str(p),'sha256':digest,'duration_seconds':report['duration'],'dimensions':'1080x1920','audio':level,'frames':frames,'ready_to_publish':True})
assert Counter(m['lang'] for m in meta)==Counter({'en':21,'ru':21,'uk':21,'es':21})
assert not json.loads((R/'qa/caption-timing-check.json').read_text())['issues']
save(R/'metadata.json',meta);lookup={m['id']:m for m in meta}
for platform in ['youtube','facebook','instagram','tiktok']:
 p=R/(platform+'-publications.json');d=json.loads(p.read_text())
 for e in d['entries']:
  if e['status'].startswith('not_uploaded'):
   m=lookup[e['id']];e.update(status='ready_pending_native_audit',sha256=m['sha256'],quality_verified_at=stamp,title=m['title']+(' #Shorts' if platform=='youtube' else ''),description=m['instagram_caption'] if platform=='instagram' else m['description'])
 save(p,d)
audit={'batch':'weekly-84-cedar-v1','verified_at':stamp,'requested_videos':84,'ready_videos':84,'unique_mp4_hashes':84,'by_language':{'en':21,'ru':21,'uk':21,'es':21},'native_publications_this_run':0,'native_schedule_not_yet_verified':True,'visual_review':'All84 answer frames; all21 English opening hooks;12 longest visual end cards; corrected Norway and Spanish longitude frames.','human_audio_listening':False,'items':items};save(R/'final-audit.json',audit)
save(R/'export-report.json',{'batch':audit['batch'],'count':84,'items':items,'verified_at':stamp})
progress={p:{'ready':84 if p!='tiktok' else 42,'scheduled_verified':0,'published_verified':0,'native_audit_pending':True} for p in ['youtube','facebook','instagram','tiktok']};save(R/'cross-platform-progress.json',progress)
text='''84/84 localized videos ready: EN21, RU21, UK21, ES21.
21 new ideas ×4languages.1080x1920,20–30seconds,Cedar,quiet original World Arena music.
Each file has unique SHA256; decoding, audio level, caption timing and rendered-frame review recorded in final-audit.json.
0 new publications/submissions in this run. Publication assignments:84YouTube+84Facebook+84Instagram+42TikTok=294; none confirmed yet.
Chrome control tool unavailable during read-only Facebook draft audit. This is not a platform upload limit.
Proposed week28November–4December2026 at11:00/15:00/19:00Europe/Madrid; native free slots still require checking. Dates after25November authorized by user.
Existing posts,schedules andStories untouched. Native account/queue/draft audit mandatory before any upload.
'''
(R/'PUBLICATION-RESULT.txt').write_text(text)
status=json.loads((R/'production-status.json').read_text());status.update(active_main_session=False,heartbeat_at=stamp,stage='files_ready_publication_blocked_browser_tool_unavailable',ready_videos=84,exported_technical_verified=84,published_verified=0,scheduled_verified=0);save(R/'production-status.json',status)
p=R.parent/'PUBLICATION-STATUS.txt';old=p.read_text();old=re.sub(r'\[WEEKLY84_STATUS\].*?\[/WEEKLY84_STATUS\]\n*','',old,flags=re.S);prefix='[WEEKLY84_STATUS]\n'+stamp+'\n'+text+'[/WEEKLY84_STATUS]\n\n';t=p.with_suffix('.tmp');t.write_text(prefix+old);t.replace(p)
print('FINAL_AUDIT84/84; PUBLICATIONS0',flush=True)
