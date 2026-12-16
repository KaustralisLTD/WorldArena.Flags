import json,subprocess,concurrent.futures,hashlib,sys
from pathlib import Path
R=Path(__file__).resolve().parent
rows=json.loads((R/'metadata.json').read_text())
if len(sys.argv)>1:rows=[m for m in rows if m['id']==sys.argv[1]]
def check(m):
 p=R/'render-assets'/m['mixed_audio'];res=subprocess.run(['/opt/homebrew/bin/ffmpeg','-hide_banner','-nostdin','-i',str(p),'-af','loudnorm=I=-16:TP=-1.5:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True)
 s=res.stderr;data=json.loads(s[s.rfind('{'):s.rfind('}')+1]);i=float(data['input_i']);peak=float(data['input_tp']);return {'id':m['id'],'mixed_audio_sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'integrated_lufs':i,'true_peak_db':peak,'loudness_range':float(data['input_lra']),'passed':-22<i<-12 and peak<=-.5,'human_listening':False}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:result=list(pool.map(check,rows))

if len(sys.argv)>1:
 existing={x['id']:x for x in json.loads((R/'qa/audio-level-audit.json').read_text())};existing.update({x['id']:x for x in result});result=list(existing.values())
(R/'qa/audio-level-audit.json').write_text(json.dumps(result,indent=2));print('Audio QA',len(result),'pass',sum(x['passed'] for x in result));print([x for x in result if not x['passed']])
