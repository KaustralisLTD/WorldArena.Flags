from pathlib import Path
import json, wave, subprocess, math
from piper import PiperVoice, SynthesisConfig
R=Path(__file__).resolve().parent
PUBLIC=R.parents[2]/'RegionMotion'/'public'/'discovery-voice'
# WorldArenaSocial/youtube-language-split/batch -> Marketing/RegionMotion
PUBLIC=R.parents[2]/'RegionMotion'/'public'/'discovery-voice'
PUBLIC.mkdir(parents=True,exist_ok=True)
rows=json.loads((R/'metadata.json').read_text())
for lang in ['en','ru','uk','es']:
 voice=PiperVoice.load(R/'voices'/'models'/(lang+'.onnx'))
 for row in [x for x in rows if x['lang']==lang]:
  raw=[]
  for i,text in enumerate(row['segments']):
   f=R/'voices'/f'{row["id"]}-{i}{"-normalized" if lang=="uk" else ""}.wav'
   if not f.exists():
    spoken=text.lower().replace('’',"'") if lang=='uk' else text
    with wave.open(str(f),'wb') as wav: voice.synthesize_wav(spoken,wav,SynthesisConfig(speaker_id=1 if lang=='es' else 0,length_scale=1.08 if lang=='uk' else .94,noise_scale=.5,noise_w_scale=.333))
   with wave.open(str(f),'rb') as w: d=w.getnframes()/w.getframerate()
   raw.append((f,d))
  # Keep a complete sentence in each beat. Slight tempo normalization, never truncate speech.
  total=sum(d for _,d in raw)
  tempo=max(1,total/26.3)
  if tempo>1.4: raise RuntimeError('Script needs shortening: '+row['id']+' '+str(total))
  cursor=0; beats=[]
  for i,(f,d) in enumerate(raw):
   out=PUBLIC/f'{row["id"]}-{i}.wav'
   subprocess.run(['/opt/homebrew/bin/ffmpeg','-y','-v','error','-i',str(f),'-af',f'atempo={tempo:.5f},loudnorm=I=-17:TP=-2:LRA=7','-ar','48000',str(out)],check=True)
   with wave.open(str(out),'rb') as w: seconds=w.getnframes()/w.getframerate()
   frames=math.ceil(seconds*30)+4
   beats.append(dict(index=i,text=row['segments'][i],from_frame=cursor,duration_frames=frames,audio=out.name,seconds=seconds))
   cursor+=frames
  row.update(beats=beats,duration_frames=max(630,cursor+12),fps=30,voice_model=lang,voice_tempo=tempo,status='voice_ready')
  assert row['duration_frames']<=900
  (R/'metadata.json.tmp').write_text(json.dumps(rows,ensure_ascii=False,indent=2));(R/'metadata.json.tmp').replace(R/'metadata.json')
  print(row['id'],row['duration_frames']/30,'seconds',flush=True)
