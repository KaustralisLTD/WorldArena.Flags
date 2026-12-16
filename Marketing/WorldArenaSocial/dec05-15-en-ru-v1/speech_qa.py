"""Independent local speech check. This does not claim human listening."""
import json,re,hashlib,difflib,os
from pathlib import Path
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(R.parent/'youtube-language-split/discovery-voice-v1/voices/asr-models'),local_files_only=True)
norm=lambda s:re.sub(r'[^\w ]','',s.lower().replace('ё','е'))
out=R/'qa/speech-audit.json'
audit=json.loads(out.read_text()) if out.exists() else {}
for m in json.loads((R/'scripts.json').read_text()):
 p=R/'audio'/(m['id']+'.wav')
 if not p.exists() or not p.with_suffix('.json').exists():continue
 h=hashlib.sha256(p.read_bytes()).hexdigest()
 source=m.get('narration_script',m['voiceover']);sh=hashlib.sha256(source.encode()).hexdigest()
 if audit.get(m['id'],{}).get('audio_sha256')==h:
  if audit[m['id']].get('script_sha256')==sh:continue
  words=audit[m['id']]['words']
 else:
  segs,_=model.transcribe(str(p),language=m['lang'],beam_size=5,word_timestamps=True,condition_on_previous_text=False,vad_filter=True,temperature=0)
  words=[{'text':w.word.strip(),'start':w.start,'end':w.end,'probability':w.probability} for s in segs for w in s.words if w.end>w.start and norm(w.word)]
 transcript=' '.join(w['text'] for w in words)
 a=norm(source).split();b=norm(transcript).split();match=difflib.SequenceMatcher(None,a,b,autojunk=False)
 changes=[{'expected':' '.join(a[i:j]),'heard':' '.join(b[x:y])} for tag,i,j,x,y in match.get_opcodes() if tag!='equal']
 tail=' '.join(b[-min(10,len(b)):]);last=norm(' '.join(source.split()[-5:]));tail_match=difflib.SequenceMatcher(None,last,tail).find_longest_match(0,len(last),0,len(tail)).size/max(1,len(last))
 audit[m['id']]={'audio_sha256':h,'script_sha256':sh,'transcript':transcript,'similarity':round(match.ratio(),3),'changes':changes,'last_words_match':round(tail_match,3),'human_listening':False,'method':'Independent faster-whisper small, VAD, zero-duration hallucinations excluded','words':words}
 temp=out.with_suffix('.tmp');temp.write_text(json.dumps(audit,ensure_ascii=False,indent=2));os.replace(temp,out)
 print(m['id'],round(match.ratio(),3),json.dumps(changes,ensure_ascii=False),flush=True)
