import json,subprocess,re,difflib,hashlib
from pathlib import Path
from faster_whisper import WhisperModel
R=Path(__file__).resolve().parent
model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(R.parent/'youtube-language-split/discovery-voice-v1/voices/asr-models'),local_files_only=True)
rows=json.loads((R/'scripts.json').read_text());out={}
p=R/'qa/tail-verification.json'
if p.exists():out=json.loads(p.read_text())
for m in rows:
 a=R/'alignment'/(m['id']+'.json')
 if not a.exists():continue
 wav=R/'audio'/(m['id']+'.wav');h=hashlib.sha256(wav.read_bytes()).hexdigest()
 if m['id'] in out and out[m['id']]['sha256']==h:continue
 data=json.loads(a.read_text());cta=m['segments'][-1]
 norm=lambda x:re.sub(r'[^\w ]','',x.lower())
 # Compare to the whole tail, allowing ASR suffix hallucinations.
 ratio=difflib.SequenceMatcher(None,norm(cta),norm(' '.join(w['text'] for w in data['recognized_words'][-len(cta.split())-3:]))).ratio()
 if ratio>.7 and data['word_similarity']>.85:continue
 clip=R/'qa'/f"{m['id']}-tail.wav"
 subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-ss',str(max(0,data['seconds']-10)),'-i',str(wav),'-af','apad=pad_dur=2','-ar','16000',str(clip)],check=True)
 segs,_=model.transcribe(str(clip),language=m['lang'],beam_size=5,word_timestamps=True,condition_on_previous_text=False,vad_filter=True)
 text=' '.join(s.text for s in segs)
 out[m['id']]={'sha256':h,'cta':cta,'tail_transcript':text,'method':'Independent 10-second tail with2-second padding and VAD; automatic transcription'}
 p.with_suffix('.tmp').write_text(json.dumps(out,ensure_ascii=False,indent=2));p.with_suffix('.tmp').replace(p)
 print(m['id'],text,flush=True)
