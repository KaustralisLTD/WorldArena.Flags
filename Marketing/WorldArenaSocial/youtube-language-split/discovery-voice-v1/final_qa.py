from pathlib import Path
import json,subprocess,hashlib,re,concurrent.futures
from datetime import datetime,timezone
R=Path(__file__).resolve().parent
rows=json.loads((R/'metadata.json').read_text())
def check(m):
 f=Path(m['file']);assert f.exists(),m['id']
 sha=hashlib.sha256(f.read_bytes()).hexdigest();assert sha==m['sha256'],m['id']
 p=json.loads(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','error','-show_streams','-show_format','-of','json',str(f)]))
 v=next(x for x in p['streams'] if x['codec_type']=='video');a=next(x for x in p['streams'] if x['codec_type']=='audio');duration=float(p['format']['duration'])
 assert (v['width'],v['height'])==(1080,1920) and 20<=duration<=30
 run=subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','info','-i',str(f),'-af','volumedetect','-f','null','-'],capture_output=True,text=True)
 assert run.returncode==0
 peak=float(re.search(r'max_volume: ([-\d.]+) dB',run.stderr)[1]);mean=float(re.search(r'mean_volume: ([-\d.]+) dB',run.stderr)[1]);assert -35<mean<-8 and peak<0
 for b in m['beats']:assert b['seconds']<=b['duration_frames']/30 and b['from_frame']+b['duration_frames']<=m['duration_frames']
 frames=[]
 for name,t in [('hook',.8),('answer',(m['beats'][2]['from_frame']+20)/30),('explain',(m['beats'][3]['from_frame']+25)/30),('end',(m['duration_frames']-20)/30)]:
  target=R/'qa'/f'{m["id"]}-final-{name}.jpg'
  subprocess.run(['/opt/homebrew/bin/ffmpeg','-y','-v','error','-ss',str(t),'-i',str(f),'-frames:v','1','-vf','scale=540:960',str(target)],check=True);frames.append(str(target))
 return {'id':m['id'],'sha256':sha,'duration_seconds':duration,'width':v['width'],'height':v['height'],'video_codec':v['codec_name'],'audio_codec':a['codec_name'],'audio_sample_rate':a['sample_rate'],'mean_db':mean,'peak_db':peak,'decode_passed':True,'voice_segments_not_truncated':True,'frames':frames,'voice_revision':m.get('voice_revision',1)}
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:result=list(pool.map(check,rows))
assert len(result)==20 and len({x['sha256'] for x in result})==20
report={'checked_at':datetime.now(timezone.utc).isoformat(),'count':20,'unique_file_hashes':20,'method':'Full MP4 decode, stream/duration/hash checks, audio level analysis, source voice timing and final-frame extraction. Speech-recognition evidence stored separately.','items':result}
t=R/'qa'/'final-technical-qa.json.tmp';t.write_text(json.dumps(report,ensure_ascii=False,indent=2));t.replace(R/'qa'/'final-technical-qa.json')
print('PASS 20/20: decode, dimensions, duration, unique hashes, audio peak and voice timing')
