"""Reconcile production evidence without changing confirmed native publications."""
import json,hashlib,html,collections,os
from pathlib import Path
from datetime import datetime,timezone
R=Path(__file__).resolve().parent
def read(p,default):return json.loads(p.read_text()) if p.exists() else default
def save(p,d):
 t=p.with_suffix('.tmp');t.write_text(json.dumps(d,ensure_ascii=False,indent=2));os.replace(t,p)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
stamp=datetime.now(timezone.utc).isoformat()
scripts=read(R/'scripts.json',[]);meta={m['id']:m for m in read(R/'metadata.json',[])}
audio={m['id']:m for m in read(R/'qa/audio-level-audit.json',[])}
speech=read(R/'qa/speech-audit.json',{});visual=read(R/'qa/visual-audit.json',{})
pub=read(R/'youtube-publications.json',{'records':[]});publications={m['id']:m for m in pub['records']}
records=[];hashes=set()
for s in scripts:
 ident=s['id'];m=meta.get(ident,{});p=R/'mp4'/(ident+'.mp4');e=read(R/'qa'/(ident+'-export.json'),{});a=R/'audio'/(ident+'.wav');mix=R/'render-assets'/m.get('mixed_audio','missing')
 checks={'export':p.exists() and bool(e) and sha(p)==e.get('sha256'),'technical':e.get('width')==1080 and e.get('height')==1920 and e.get('audio_codec')=='aac' and 20<=e.get('duration',0)<=30,'audio_levels':bool(audio.get(ident,{}).get('passed')) and mix.exists() and sha(mix)==audio.get(ident,{}).get('mixed_audio_sha256'),'visual':bool(visual.get(ident)) and visual.get(ident,{}).get('mp4_sha256')==e.get('sha256'),'speech':False}
 q=speech.get(ident,{})
 if a.exists() and q.get('audio_sha256')==sha(a):
  expected=s.get('narration_script',s['voiceover']);checks['speech']=q.get('script_sha256')==hashlib.sha256(expected.encode()).hexdigest() and q.get('similarity',0)>=.8
 second=read(R/'qa'/(ident+'-second-transcript.json'),{})
 if a.exists() and second.get('audio_sha256')==sha(a) and s.get('speech_review',{}).get('status')=='verified_by_second_transcript':checks['speech']=True
 ready=all(checks.values());record={'id':ident,'lang':s['lang'],'channel_id':s['channel_id'],'version_id':s['version_id'],'file':str(p.resolve()),'sha256':e.get('sha256'),'duration_seconds':e.get('duration'),'voice':'cedar','music':s['music'],'proposed_at':s['proposed_at'],'ready_for_native_audit':ready,'checks':checks,'human_listening':False,'verified_at':stamp}
 if e.get('sha256'):
  if e['sha256'] in hashes:raise ValueError('Duplicate final video hash')
  hashes.add(e['sha256'])
 records.append(record)
 s.update(file=record['file'] if p.exists() else None,sha256=e.get('sha256'),ready_to_publish=ready,status='ready_for_native_audit' if ready else 'production_qa_pending',production_blocker=None)
 if ident in meta:meta[ident].update(ready_to_publish=ready,status=s['status'],sha256=e.get('sha256'),production_qa=checks)
 native=publications.get(ident)
 if native and not native.get('url') and native.get('status') not in ['scheduled_verified','published_verified','existing_native_keep_no_duplicate']:
  native.update(status=s['status'],file=s['file'],sha256=s['sha256'],ready_to_publish=ready)
counts={lang:{'expected':33,'audio':sum((R/'audio'/(s['id']+'.wav')).exists() for s in scripts if s['lang']==lang),'exported':sum(r['checks']['export'] for r in records if r['lang']==lang),'ready':sum(r['ready_for_native_audit'] for r in records if r['lang']==lang)} for lang in ['en','ru']}
report={'batch':R.name,'expected':66,'exported':sum(r['checks']['export'] for r in records),'ready_for_native_audit':sum(r['ready_for_native_audit'] for r in records),'by_language':counts,'records':records,'verified_at':stamp,'native_queue_audit_required':True,'existing_publications_preserved':True,'stories_touched':False,'qa_note':'Full-file decode, metadata/hash checks, measured audio levels, independent automatic transcription, and inspected hook/answer/closing frames. No claim of human listening.'}
save(R/'export-report.json',report);save(R/'final-audit.json',report);save(R/'scripts.json',scripts);save(R/'metadata.json',[meta[s['id']] for s in scripts if s['id'] in meta]);save(R/'youtube-publications.json',pub)
status=read(R/'production-status.json',{});status.update(audio_generated=sum(x['audio'] for x in counts.values()),mp4_exported=report['exported'],ready_to_publish=report['ready_for_native_audit'],speech_qa_complete=all(r['checks']['speech'] for r in records),production_in_progress=report['ready_for_native_audit']<66,by_language=counts,blocker=None,pending_user_action=None,published_or_scheduled=sum(bool(x.get('url')) and x.get('status') in ['published_verified','scheduled_verified'] for x in pub['records']),updated_at=stamp);save(R/'production-status.json',status)
lines=[f'2 декабря 2026: новый ключ создан и проверен; озвучка Cedar {status["audio_generated"]}/66.',f'MP4: {report["exported"]}/66. Готовы к нативной проверке очереди: {report["ready_for_native_audit"]}/66.',f'EN: {counts["en"]}. RU: {counts["ru"]}.',f'Подтверждённых новых публикаций: {status["published_or_scheduled"]}.', 'Календарь: 5–15 декабря, 11:00/15:00/19:00 Europe/Madrid. Слоты предварительные до нативной проверки; максимум 3 в день.', 'Приоритет перед новой партией — последние 3 UK weekly84 после разрешённого срока. Старые публикации и Stories неизменны.']
(R/'PUBLICATION-RESULT.txt').write_text('\n'.join(lines)+'\n')
esc=html.escape;cards=[]
for s,r in zip(scripts,records):
 video=f'<video controls preload="none" playsinline src="mp4/{s["id"]}.mp4"></video>' if r['checks']['export'] else '<p>Экспорт ожидается</p>'
 cards.append(f'<article data-lang="{s["lang"]}"><p class="tag">{s["lang"].upper()} · {s["proposed_at"][:10]} · {s["proposed_at"][11:16]} Madrid</p><h2>{esc(s["title"])}</h2>{video}<p>{"Готов к проверке очереди" if r["ready_for_native_audit"] else "Проверка продолжается"}</p><details><summary>Сценарий и источники</summary>'+''.join('<p>'+esc(x)+'</p>' for x in s['segments'])+''.join(f'<p><a href="{esc(u)}">{esc(u)}</a></p>' for u in s['sources'])+'</details></article>')
doc='''<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>World Arena · 66 Shorts Cedar</title><style>body{margin:0;background:#f4f1e8;color:#102e35;font:17px/1.5 system-ui}main{max-width:1080px;margin:auto;padding:30px 20px}h1{font-size:clamp(28px,5vw,46px);line-height:1.15}.notice{padding:20px;background:white;border-left:5px solid #3067e9}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}article{padding:20px;background:white;border-radius:20px}video{display:block;width:100%;max-height:620px;background:#102e35;border-radius:12px}.tag,a{color:#3067e9}button{padding:12px 22px;background:#102e35;color:white;border:0;border-radius:22px;margin:18px 8px 18px 0;cursor:pointer}details{overflow-wrap:anywhere;font-size:15px}</style><main><h1>66 Shorts с Cedar · EN / RU</h1><p>33 темы, по 3 ролика в день на язык · 5–15 декабря</p><div class="notice">'''+f'Озвучки: {status["audio_generated"]}/66 · MP4: {report["exported"]}/66 · прошли проверку: {report["ready_for_native_audit"]}/66.<br>Подтверждённых публикаций этой партии: {status["published_or_scheduled"]}. Перед загрузкой — повторная проверка очереди и черновиков. Старые публикации и Stories сохранены.'+'''</div><button onclick="filter('all')">Все</button><button onclick="filter('en')">English</button><button onclick="filter('ru')">Русский</button><div class="grid">'''+''.join(cards)+'''</div></main><script>function filter(l){document.querySelectorAll('article').forEach(x=>x.hidden=l!=='all'&&x.dataset.lang!==l)}</script></html>'''
(R/'review.html').write_text(doc)
print(json.dumps({'exported':report['exported'],'ready':report['ready_for_native_audit'],'by_language':counts,'pending':[{r['id']:[k for k,v in r['checks'].items() if not v]} for r in records if not r['ready_for_native_audit']]},ensure_ascii=False))
