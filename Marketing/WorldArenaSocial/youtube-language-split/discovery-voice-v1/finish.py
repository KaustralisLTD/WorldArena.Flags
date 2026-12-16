from pathlib import Path
from datetime import datetime,timezone
import json,shutil
R=Path(__file__).resolve().parent;now=datetime.now(timezone.utc).isoformat()
def save(p,data):
 t=p.with_name(p.name+'.tmp');t.write_text(json.dumps(data,ensure_ascii=False,indent=2));t.replace(p)
meta=json.loads((R/'metadata.json').read_text());qa=json.loads((R/'qa/final-technical-qa.json').read_text());assert qa['count']==20
checks={x['id']:x for x in qa['items']}
for m in meta:
 assert checks[m['id']]['sha256']==m['sha256']
 m.update(status='ready_native_audit_required',ready_to_publish=True,native_audit_required=True,production_verified_at=now)
 m['speech_qa']={'method':'Automated recognition compared with source scripts; names/answers/numbers reviewed; improved takes selected for five UK and BledRU; human listening not claimed.','voice_revision':m.get('voice_revision',1),'human_listening':False}
 if m['lang']=='en':
  m['description']=m['description'].replace('Alba corpus (University of Edinburgh)','Alba corpus: Cassia Valentini-Botinhao and Junichi Yamagishi (2019), University of Edinburgh')
  m['attribution']=m['attribution'].replace('Alba corpus (University of Edinburgh)','Alba corpus: Cassia Valentini-Botinhao and Junichi Yamagishi (2019), University of Edinburgh')
 if m['lang']=='es':
  m['description']=m['description'].replace('corpus Sharvard (Universidad de Edimburgo)','corpus Sharvard: Vincent Aubanel, Maria Luisa Garcia Lecumberri y Martin Cooke (2014), LISTA Consortium')
  m['attribution']=m['attribution'].replace('corpus Sharvard (Universidad de Edimburgo)','corpus Sharvard: Vincent Aubanel, Maria Luisa Garcia Lecumberri y Martin Cooke (2014), LISTA Consortium')
save(R/'metadata.json',meta)
j=json.loads((R/'youtube-publications.json').read_text());by={x['id']:x for x in meta}
for item in j['items']:
 m=by[item['id']]
 assert item.get('url') is None
 item.update(status='ready_native_audit_required',publication_status='not_uploaded',export_sha256=m['sha256'],voice_revision=m.get('voice_revision',1),production_verified_at=now,native_status=None,verified_at=None,url=None)
j['updated_at']=now;save(R/'youtube-publications.json',j)
progress={'updated_at':now,'authorized_count':20,'scripts_ready':20,'voiceovers_ready':20,'compositions_ready':20,'exported_count':20,'production_qa_passed':20,'remaining_exports':0,'published_or_scheduled_verified':0,'remaining_publications':20,'ready_by_language':{l:5 for l in ['en','ru','uk','es']},'blocker':None,'next_step':'Finish previous 52 nov20-25-v1 uploads after channel retry_not_before, then these 20 after native queue/draft audit.','native_queue_audit_performed':False,'files_deleted':False,'stories_touched':False,'duration_range_seconds':[min(x['duration_seconds'] for x in qa['items']),max(x['duration_seconds'] for x in qa['items'])]}
save(R/'progress.json',progress)
save(R/'final-audit.json',{'verified_at':now,'scope':'Local production only; not publication verification','technical_report':'qa/final-technical-qa.json','speech_reports':['qa/speech-recognition.json','qa/speech-recognition-v2.json','qa/speech-final-DiscoveryVoiceLatitudeUK.json'],'visual_review':'Final hook/reveal/explanation/end frames reviewed for all languages; Jamaica overlap fixed; latitude coordinates hidden until reveal.','count':20,'unique_hashes':20,'published':0,'remaining_to_publish':20,'archived_voice_revision_1':'Six superseded MP4 preserved in mp4/voice-revision-1; do not upload.'})
p=R.parent/'content-routing-inventory.json';d=json.loads(p.read_text());d['daily_batches']['discovery-voice-v1'].update(prepared=20,prepared_exports=20,ready_remaining=20,remaining_exports=0,confirmed=0,remaining=20,blocker=None,updated_at=now);save(p,d)
result='18 ноября 2026 — discovery-voice-v1\n\nГотово20/20 MP4:5тем × EN/RU/UK/ES. Вертикальные1080×1920,H264/AAC,21–28.2сек,озвучка+Original World Arena discovery beat v6,объяснениеответа. Все20уникальныеSHA256,полностьюдекодированы,звуковыепикибезклиппинга,речьнеобрезана. Автоматическое распознавание сверено со сценариями; человеческое прослушивание не заявляется. Улучшены5украинскихголосов(Mykyta+ударения) иBledRU(Dmitri);остальныеRUсохраненыDenis,ENalba,ESsharvard. Атрибуциивmetadata.\n\nПубликаций0/20. Прежняяпартияnov20-25-v1:20/72подтверждены,52остаются. Порядокпользователя:сначала52,потомновые20. Не начинать до channel-limits.json;19NovEN20:54,RU21:03,UK21:13Madridсамыеранниебезопасныесроки,ежедневныйзапуск23:00. Проверкаочереди/черновиковпередкаждойзагрузкой,без дублей,одинканалзараз. Подтверждённыеслотыиархивсохранять. Новым20датыещёненазначены;свободныебудущиеслоты,максимум4/день/канал. Storiesнетронуты.\n\nПредыдущая нехватка места устранена пользователем. Никаких удалений. Старые6экспортов озвучки лежатвmp4/voice-revision-1,непубликовать. ИспользоватьтолькофайлыиSHAизтекущейmetadataиyoutube-publications.\n'
t=R/'PUBLICATION-RESULT.txt.tmp';t.write_text(result);t.replace(R/'PUBLICATION-RESULT.txt')
p=R.parents[1]/'PUBLICATION-STATUS.txt';old=p.read_text();prefix='18Nov2026 — discovery-voice-v1 ЗАВЕРШЁН ЭКСПОРТ20/20,5накаждыйEN/RU/UK/ES. ПровереныфинальныеMP4,звук/длительность/монтаж,20уникальныххешей;21–28.2сек. ОзвучкаулучшенаUK5иBledRU. Публикаций0/20,нативнаяпроверкаочередиещёпредстоит. Блокместаснят,ничегонеудаляли. Порядокпоответупользователя:послелимитовсначала52nov20-25-v1,затем20discovery-voice-v1. Источникиprogress.json,final-audit.json,metadata.json,youtube-publications.json соответствующейпартии. Stories не тронуты.\n\n';t=p.with_name(p.name+'.tmp');t.write_text(prefix+old);t.replace(p)
print(json.dumps(progress,ensure_ascii=False))
