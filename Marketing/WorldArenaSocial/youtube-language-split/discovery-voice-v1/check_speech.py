from pathlib import Path
import json, subprocess, re, difflib, os
import numpy as np
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent
P=R.parents[2]/'RegionMotion'/'public'/'discovery-voice'
os.environ['HF_HUB_DISABLE_XET']='1'
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(R/'voices'/'asr-models'))
rows=json.loads((R/'metadata.json').read_text())
if os.environ.get('SPEECH_REVISION')=='2':
 revisions={x['id']:x for x in json.loads((R/'voice-revision.json').read_text())}
 rows=[{**m,**revisions[m['id']]} for m in rows if m['id'] in revisions]
out=R/'qa'/('speech-recognition-v2.json' if os.environ.get('SPEECH_REVISION')=='2' else 'speech-recognition.json')
if os.environ.get('ONLY_SPEECH_ID'):
 rows=[m for m in rows if m['id']==os.environ['ONLY_SPEECH_ID']]
 out=R/'qa'/('speech-final-'+os.environ['ONLY_SPEECH_ID']+'.json')
report=json.loads(out.read_text()) if out.exists() else []
def norm(s): return re.findall(r'\w+',s.lower().replace('ё','е'))
for m in rows:
 if any(r['id']==m['id'] for r in report):continue
 arrays=[]
 for b in m['beats']:
  raw=subprocess.check_output(['/opt/homebrew/bin/ffmpeg','-v','error','-i',str(P/b['audio']),'-f','f32le','-ar','16000','-ac','1','pipe:1'])
  a=np.frombuffer(raw,dtype=np.float32);expected=round(b['duration_frames']/30*16000)
  if len(a)>expected:raise RuntimeError('Voice truncated '+m['id'])
  arrays.append(np.pad(a,(0,expected-len(a))))
 audio=np.concatenate(arrays)
 segs,info=model.transcribe(audio,language=m['lang'],beam_size=5,condition_on_previous_text=False,vad_filter=False)
 segments=[{'start':s.start,'end':s.end,'text':s.text,'avg_logprob':s.avg_logprob} for s in segs]
 heard=' '.join(s['text'].strip() for s in segments)
 ratio=difflib.SequenceMatcher(None,norm(m['voiceover']),norm(heard)).ratio()
 entry={'id':m['id'],'language':m['lang'],'transcript':heard,'script':m['voiceover'],'word_similarity':round(ratio,3),'segments':segments,'method':'Local faster-whisper small, no prompt containing the expected script. Automated evidence, not human listening.'}
 report.append(entry);t=out.with_suffix('.tmp');t.write_text(json.dumps(report,ensure_ascii=False,indent=2));t.replace(out)
 print(m['id'],round(ratio,3),heard,flush=True)
