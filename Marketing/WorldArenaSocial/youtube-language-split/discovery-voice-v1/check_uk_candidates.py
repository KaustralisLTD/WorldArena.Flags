from pathlib import Path
import json
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=2,download_root=str(R/'voices/asr-models'),local_files_only=True)
out=[]
for n in [0,1,2]:
 segs,_=model.transcribe(str(R/'qa'/f'uk-stressed-{n}.wav'),language='uk',beam_size=5,condition_on_previous_text=False)
 text=' '.join(s.text for s in segs);out.append({'speaker':n,'transcript':text});print(n,text,flush=True)
(R/'qa'/'uk-candidates-transcripts.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
