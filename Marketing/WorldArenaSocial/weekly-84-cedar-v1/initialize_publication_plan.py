import json
from pathlib import Path
from datetime import datetime,timezone
R=Path(__file__).resolve().parent
rows=json.loads((R/'scripts.json').read_text())
routes={
'youtube':{'en':'UCEt4IZD7SyY04-Qpxg--Xcg','ru':'UCxF8bavzO8N3ueyCaXQ3zVQ','uk':'UCzLjsyZqRatw-GMm-FLh6VQ','es':'UC73vz9oSUwvYRJhVLmru7IA'},
'facebook':{'en':'61596587076381','ru':'61596600096081','uk':'61596655443558','es':'61595750334521'},
'instagram':{'en':'worldarena.games.en','ru':'worldarena.games.ru','uk':'worldarena.games.ua','es':'worldarena.games'},
 'tiktok':{'en':'worldarena.games.en','es':'worldarena.games'}}
for platform,channels in routes.items():
 p=R/(platform+'-publications.json')
 if p.exists():continue
 entries=[]
 for m in rows:
  if m['lang'] not in channels:continue
  entries.append({'id':m['id'],'version_id':m['version_id'],'lang':m['lang'],'platform':platform,'channel_id_or_handle':channels[m['lang']],'file':str(R/'mp4'/(m['id']+'.mp4')),'title':m['title']+(' #Shorts' if platform=='youtube' else ''),'description':m['instagram_caption'] if platform=='instagram' else m['description'],'proposed_at':m['proposed_at'],'planned_at':None,'status':'not_uploaded_pending_quality_and_native_audit','url':None,'native_id':None,'verified_at':None,'native_status':None,'protected_existing_posts':True})
 p.write_text(json.dumps({'batch':'weekly-84-cedar-v1','created_at':datetime.now(timezone.utc).isoformat(),'dates_after_25_explicitly_authorized':True,'new_videos_per_day_per_language':3,'entries':entries},ensure_ascii=False,indent=2))
print('Initialized journals:84 YT,84 FB,84 IG,42 TikTok. No submissions.')
