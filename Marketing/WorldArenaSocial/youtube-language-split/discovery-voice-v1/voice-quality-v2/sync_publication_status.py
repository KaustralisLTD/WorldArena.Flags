import json,os
from pathlib import Path
from datetime import datetime,timezone
R=Path(__file__).resolve().parent;B=R.parent;BASE=B.parents[1]
def save(p,d):
 t=p.with_suffix('.tmp');t.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n');os.replace(t,p)
stamp=datetime.now(timezone.utc).isoformat();p=B/'cross-platform-progress.json';d=json.loads(p.read_text());total=0
for platform,langs in d['platforms'].items():
 rows=json.loads((B/(platform+'-publications.json')).read_text())['items']
 for lang,value in langs.items():
  value['confirmed']=sum(x['lang']==lang and x['status'] in ['scheduled_verified','published_verified'] for x in rows);total+=value['confirmed']
d.update(updated_at=stamp,confirmed=total,remaining=70-total)
d['remaining_blockers']['instagram']='EN5 and ES5 scheduled_verified; RU1 and UK1 published_verified. RU/UK four each remain; native web scheduling unavailable at last audit. All pending media now Cedar. Next requires appropriate account session.'
d['publication_hold']={'status':'cedar_revision_ready_native_audit_required','ready':20,'old_voice_uploads_forbidden':True,'metadata':str(R/'metadata.json'),'existing_posts_preserved':True}
save(p,d)
ig=json.loads((B/'instagram-publications.json').read_text())['items'];es=[x for x in ig if x['lang']=='es'];assert all(x['status']=='scheduled_verified' for x in es)
report={'updated_at':stamp,'production_revoiced_this_run':19,'production_total_ready':20,'new_confirmed_this_run':{'instagram':{'es':5}},'all_platform_confirmed':total,'all_platform_remaining':70-total,'spanish_slots':[{k:x.get(k) for k in ['id','planned_at','url','file','version_id','verified_at']} for x in es],'stories_touched':False,'other_platforms_modified':False}
save(R/'continuation-2026-11-19.json',report)
summary=f'''19 November 2026 — Cedar revision complete: 20/20 videos (approved pilot plus 19 revoiced exports), five per EN/RU/UK/ES. Natural narration speed, scenes and captions aligned to voice, quiet original music with ducking. Complete decode, dimensions, duration, loudness and six-frame visual checks passed. Independent ASR used for script checks; no claim of human listening. All original files preserved.

NEW THIS RUN: Instagram ES 5/5 scheduled_verified with Cedar. Border19Nov16:00; Bled19Nov18:00; Name20Nov12:00; Jamaica20Nov16:00; Latitude20Nov20:00, Europe/Madrid. Each unique after reload, exact date/time and sound verified in saved editor. Instagram served720x1280 previews; source1080x1920. AI-label switch requested but saved editor shows off; synthetic narration explicitly disclosed in Spanish captions. No repeated submission to repair that toggle.

BATCH TOTAL: {total}/70 platform placements confirmed; {70-total} remain. TikTok EN5/5 ES5/5; Instagram EN5/5 ES5/5 RU1/5 UK1/5; Facebook EN5/5 ES5/5 RU0/5 UK0/5; YouTube ES5/5 EN0/5 RU0/5 UK0/5. Existing confirmations retain their original media and schedules; they are never replaced with duplicate Cedar uploads. Remaining placements use voice-quality-v2 metadata and updated platform journal file/hash. Old Piper files are forbidden for new uploads.

Remaining: Instagram RU/UK four each (correct account session and scheduling availability must be checked); Facebook RU/UK five each (pages not confirmed created); YouTube EN/RU/UK five each after current retry deadlines19Nov20:54/21:03/21:13Madrid. The evening YouTube automation now references Cedar and preserves all confirmed old posts. The older52 nov20-25-v1 remain after discovery priority. Stories untouched.
'''
(B/'PUBLICATION-RESULT.txt').write_text(summary)
p=BASE/'PUBLICATION-STATUS.txt';old=p.read_text();headline='PRIORITY 19 Nov: CEDAR REVISION APPROVED AND READY20/20. New Instagram ES5/5 scheduled and verified19–20Nov. Discovery batch37/70 confirmed,33 remain. Only unconfirmed placements may use voice-quality-v2 metadata/file/hash; never duplicate confirmed old versions. YouTube EN/RU/UK waits until current evening retry deadlines; automation updated. See discovery-voice-v1/PUBLICATION-RESULT.txt. Stories untouched.\n\n'
if not old.startswith(headline):
 t=p.with_suffix('.tmp');t.write_text(headline+old);os.replace(t,p)
print(json.dumps(report,ensure_ascii=False))
