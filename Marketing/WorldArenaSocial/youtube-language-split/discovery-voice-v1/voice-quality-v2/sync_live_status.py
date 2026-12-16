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
ig=json.loads((B/'instagram-publications.json').read_text())['items'];cedar=[x for x in ig if x.get('voice')=='cedar' and x['status'] in ['scheduled_verified','published_verified']];by={s:sum(x['lang']==s for x in cedar) for s in ['en','ru','uk','es']}
d['remaining_blockers']['instagram']='EN5 and ES5 complete. RU/UK web scheduling unavailable; publish only within daily cap including existing posts. Correct sessions now available through Home > Switch accounts. Consult current per-item statuses and daily counts.'
d['publication_hold']={'status':'cedar_revision_ready_native_audit_required','ready':20,'old_voice_uploads_forbidden':True,'metadata':str(R/'metadata.json'),'existing_posts_preserved':True};save(p,d)
report={'updated_at':stamp,'production_revoiced_this_run':19,'production_total_ready':20,'new_confirmed_this_run':{'instagram':by},'all_platform_confirmed':total,'all_platform_remaining':70-total,'instagram_cedar_confirmations':[{k:x.get(k) for k in ['id','status','planned_at','url','file','version_id','verified_at']} for x in cedar],'stories_touched':False,'other_platforms_modified':False};save(R/'continuation-2026-11-19.json',report)
summary=f'''19 November 2026 — Cedar revision complete: 20/20 videos (approved pilot plus 19 revoiced exports), five per EN/RU/UK/ES. Natural speech speed; scenes/captions aligned; quiet original music with ducking. Decode, dimensions, duration, loudness and six-frame visual checks passed. Independent ASR used for script checks; no human listening claimed. Original files preserved.

NEW CEDAR INSTAGRAM CONFIRMATIONS: {by}. Spanish five scheduled19–20Nov; Russian/Ukrainian entries published only where verified in journal. Every confirmed entry unique after reload. Saved Spanish editor confirms date/time and sound. Source1080x1920; Instagram saved previews720x1280. AI-label switch requested; saved scheduled editor shows off, so synthetic narration also disclosed in captions. No repeated uploads for label state.

BATCH TOTAL: {total}/70 placements confirmed; {70-total} remain. Per-language platform counts: {json.dumps(d['platforms'],ensure_ascii=False)}.

All confirmed original media/URLs/schedules preserved. Pending placements use voice-quality-v2/metadata.json and updated platform-journal file/hash. Old Piper files forbidden for new uploads. RU/UK native web scheduling unavailable; respect four posts per day including earlier Border. Facebook RU/UK pages not yet confirmed created. YouTube EN/RU/UK retry deadlines19Nov20:54/21:03/21:13Madrid; evening automation updated to Cedar. Older52nov20-25-v1 follow discovery. Stories untouched.
'''
(B/'PUBLICATION-RESULT.txt').write_text(summary)
p=BASE/'PUBLICATION-STATUS.txt';old=p.read_text();headline=f'CURRENT19Nov CEDAR:20/20 revision exports ready; new Instagram confirmations {by}. Discovery placements {total}/70 confirmed,{70-total} remain. Only pending placements use voice-quality-v2; preserve original confirmed posts/schedules. Native queue/profile reloaded after each confirmation. See discovery-voice-v1/PUBLICATION-RESULT.txt. YouTube waits for evening retry deadlines; automation updated. Stories untouched.\n\n';t=p.with_suffix('.tmp');t.write_text(headline+old);os.replace(t,p)
print(json.dumps({'new_instagram_cedar':by,'confirmed':total,'remaining':70-total},ensure_ascii=False))
