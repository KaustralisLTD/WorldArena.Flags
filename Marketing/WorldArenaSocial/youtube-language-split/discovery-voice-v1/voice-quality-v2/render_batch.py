import json,subprocess,hashlib
from datetime import datetime,timezone
from produce_batch import R,MOTION,probe,save
rows=json.loads((R/'metadata.json').read_text());result=[]
# Spanish first, then each remaining language. Pilot already approved.
rows=sorted(rows,key=lambda m:({'es':0,'en':1,'ru':2,'uk':3}[m['lang']],m['id']))
for m in rows:
 ident=m['id'];out=R/'mp4'/(ident+'.mp4');qa=R/'qa'/(ident+'-export.json')
 if ident=='DiscoveryCedarBorderUK':continue
 if qa.exists() and out.exists():continue
 log=R/'qa'/(ident+'-render.log')
 print('RENDER '+ident,flush=True)
 with log.open('w') as f:
  p=subprocess.run([str(MOTION/'node_modules/.bin/remotion'),'render','src/cedar-entry.ts',ident,str(out),'--codec=h264','--crf=18','--concurrency=2','--log=error'],cwd=MOTION,stdout=f,stderr=subprocess.STDOUT)
 if p.returncode:raise SystemExit('Render failed; inspect '+str(log))
 info=probe(out);v=next(x for x in info['streams'] if x['codec_type']=='video');a=next(x for x in info['streams'] if x['codec_type']=='audio');duration=float(info['format']['duration'])
 assert (v['width'],v['height'],v['codec_name'])==(1080,1920,'h264') and a['codec_name']=='aac' and 20<=duration<=30
 subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True,capture_output=True)
 report={'id':ident,'file':str(out),'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'duration_seconds':duration,'width':1080,'height':1920,'audio_codec':'aac','voice':'cedar','decode_verified':True,'verified_at':datetime.now(timezone.utc).isoformat(),'status':'technical_export_verified_visual_review_required'}
 save(qa,report);result.append(report);save(R/'export-progress.json',result);print('EXPORTED '+ident+' '+str(duration),flush=True)
print('ALL_19_EXPORTED',flush=True)
