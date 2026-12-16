import json,subprocess,io,re
from produce_batch import R,FF,save
rows=json.loads((R/'metadata.json').read_text())
for m in rows:
 f=R/'mp4'/(m['id']+'.mp4');qa=R/'qa'/(m['id']+'-export.json')
 if not qa.exists():continue
 out=R/'qa'/(m['id']+'-contact.jpg')
 if out.exists() and (R/'qa'/(m['id']+'-loudness.json')).exists():continue
 frames=[.2,m['beats'][1]['from_frame']/30+.2,m['beats'][2]['from_frame']/30+.3,m['beats'][3]['from_frame']/30+.5,m['beats'][4]['from_frame']/30+.3,m['duration_seconds']-.35]
 inputs=[]
 for i,t in enumerate(frames):
  frame=R/'qa'/(m['id']+f'-frame{i}.png')
  subprocess.run([FF,'-v','error','-y','-ss',str(t),'-i',str(f),'-frames:v','1','-vf','scale=270:480',str(frame)],check=True)
  inputs.extend(['-i',str(frame)])
 subprocess.run([FF,'-v','error','-y',*inputs,'-filter_complex','hstack=inputs=6','-frames:v','1',str(out)],check=True)
 p=subprocess.run([FF,'-hide_banner','-i',str(f),'-af','loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
 report=json.JSONDecoder().raw_decode(p.stderr[p.stderr.rfind('{'):])[0];save(R/'qa'/(m['id']+'-loudness.json'),report)
 print(m['id'],report['input_i'],report['input_tp'],str(out),flush=True)
