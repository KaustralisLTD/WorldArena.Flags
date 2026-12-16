from pathlib import Path
from datetime import datetime,timezone
import json
R=Path(__file__).resolve().parent
def save(p,data):
 t=p.with_name(p.name+'.tmp');t.write_text(json.dumps(data,ensure_ascii=False,indent=2));t.replace(p)
now=datetime.now(timezone.utc).isoformat()
meta=json.loads((R/'metadata.json').read_text())
state={'updated_at':now,'authorized_count':20,'scripts_ready':20,'voiceovers_ready':20,'compositions_ready':20,'exported_count':2,'exported_ids':[m['id'] for m in meta if m.get('sha256')],'published_or_scheduled_verified':0,'remaining_exports':18,'remaining_publications':20,'blocker':'disk_space_exhausted','last_free_disk_mib':116,'requested_free_disk_gb':'3–5','files_deleted':False,'native_queue_audit_performed':False,'publication_requires_native_audit':True,'stories_touched':False}
save(R/'progress.json',state)
save(R/'authorization.json',{'authorized_at':'2026-11-18','scope':'5 topics × 4 languages; 20–30 seconds; voiceover, music, answer explanation; then corresponding YouTube channels; no duplicates; no Stories','count':20,'language_channels':{m['lang']:m['channel_id'] for m in meta},'existing_uploads_preserved':True,'finite_batch':True})
save(R/'qa'/'technical-audio-qa.json',{'checked_at':now,'id':'DiscoveryVoiceBorderRU','duration_seconds':24.75,'width':1080,'height':1920,'codec':'H264/AAC','mean_db':-18.1,'peak_db':-1.9,'voice_and_music_present_in_source':True,'human_listening_review':False,'note':'Waveform/metadata and signal-level verification; not a claim of human listening.'})
p=R.parent/'content-routing-inventory.json';d=json.loads(p.read_text());d.setdefault('daily_batches',{})['discovery-voice-v1']={'scope':'New user-authorized 18Nov finite20 narrated quizzes, five topics × EN/RU/UK/ES','scripts_ready':20,'voiceovers_ready':20,'prepared_exports':2,'confirmed':0,'remaining':20,'remaining_exports':18,'metadata':str(R/'metadata.json'),'publication_journal':str(R/'youtube-publications.json'),'blocker':'disk_space_exhausted','updated_at':now};save(p,d)
p=R.parents[1]/'PUBLICATION-STATUS.txt';old=p.read_text();prefix='18Nov2026 — НОВАЯ ПАРТИЯ discovery-voice-v1: разрешены20 квизов (5 тем × EN/RU/UK/ES),20–30сек,озвучка+оригинальнаямузыка+объяснение. Готовы20сценариев/озвучек/композиций; экспортированы2 (BorderEN/RU),18экспортовостаются. Публикаций0/20. Экспорт остановлен No space left on device; ~116MiB свободно, требуется3–5GB, ничего не удалять. Источник youtube-language-split/discovery-voice-v1/progress.json и PUBLICATION-RESULT.txt. Сначала завершить ранее согласованные52 nov20-25-v1, затем20новых послеэкспорта/QA/нативнойдедупликации. Старыеочереди иStories не тронуты.\n\n';t=p.with_name(p.name+'.tmp');t.write_text(prefix+old);t.replace(p)
print(json.dumps(state,ensure_ascii=False))
