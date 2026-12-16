import sys,json,os,re,urllib.request,urllib.error,hashlib,subprocess,math,shutil
from pathlib import Path
from datetime import datetime,timezone
R=Path(__file__).resolve().parent
OLD=R.parent/'youtube-language-split/discovery-voice-v1/voice-quality-v2'
sys.path.insert(0,str(OLD))
import produce_batch as old
from faster_whisper import WhisperModel
old.R=R;old.PUBLIC=R.parents[1]/'RegionMotion/public/facebook-next';old.PUBLIC.mkdir(exist_ok=True)
rows=json.loads((R/'scripts.json').read_text())
def save(p,d):old.save(p,d)
def stamp():return datetime.now(timezone.utc).isoformat()
def generate():
 match=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',old.ENV.read_text(),re.M)
 if not match:raise SystemExit('Authorized credential unavailable')
 key=match.group(1).strip().strip('\"\'')
 for m in rows:
  ident=m['id'];wav=R/'audio'/(ident+'.wav');report=wav.with_suffix('.json');pending=wav.with_suffix('.pending.json')
  if wav.exists() and report.exists():continue
  if pending.exists() and json.loads(pending.read_text()).get('status')!='dns_failure_verified_no_connection':raise SystemExit('Unconfirmed request exists: '+ident)
  if shutil.disk_usage(R).free<600*1024**2:raise SystemExit('Low disk: stopped before request')
  reqbody={'model':'gpt-4o-mini-tts','voice':'cedar','input':m['voiceover'],'response_format':'wav','instructions':f"Speak in native {old.LANG[m['lang']]}. "+old.STYLE+' The complete delivery should take 24 to 28 seconds. Short natural pauses. Do not speak the instructions.'}
  save(pending,{'id':ident,'status':'request_started','at':stamp()})
  req=urllib.request.Request('https://api.openai.com/v1/audio/speech',data=json.dumps(reqbody).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key,'OpenAI-Project':old.PROJECT})
  try:
   with urllib.request.urlopen(req,timeout=150) as response: raw=response.read();rid=response.headers.get('x-request-id')
  except urllib.error.HTTPError as e:
   save(pending,{'status':'failed','http_status':e.code,'at':stamp()});raise SystemExit('HTTP '+str(e.code)) from None
  except Exception:
   save(pending,{'status':'transport_failed_no_response','at':stamp()});raise SystemExit('Network request failed; no automatic retry') from None
  wav.write_bytes(raw);seconds=float(old.probe(wav)['format']['duration'])
  save(report,{'id':ident,'voice':'cedar','request_id':rid,'project_id':old.PROJECT,'seconds':seconds,'input':m['voiceover'],'generated_at':stamp(),'sha256':hashlib.sha256(raw).hexdigest()});save(pending,{'status':'completed','at':stamp()})
  print('VOICE '+ident+' '+str(seconds),flush=True)
def prepare():
 model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(OLD.parent/'voices/asr-models'),local_files_only=True)
 out=[];issues=[]
 cached={x["id"]:x for x in json.loads((R/"metadata.json").read_text())} if (R/"metadata.json").exists() else {}
 for m in rows:
  if not (R/'audio'/(m['id']+'.wav')).exists():continue
  if m['id'] in cached and cached[m['id']]['voiceover']==m['voiceover']:
   out.append(cached[m['id']]);continue
  a=old.align(m,model)
  try:
   n=old.prepare(m,a);n.update({'id':m['id'],'version_id':m['version_id'],'mixed_audio':'facebook-next/'+m['id']+'-mix.wav','description':m['description'],'file':str(R/'mp4'/(m['id']+'.mp4'))})
   out.append(n)
  except ValueError as e:issues.append(str(e))
  save(R/'metadata.json',out);save(R/'preparation-issues.json',issues)
 save(R.parents[1]/'RegionMotion/src/facebook-next/data.json',out)
 print(json.dumps({'prepared':len(out),'issues':issues}),flush=True)
if __name__=='__main__':
 if sys.argv[1]=='generate':generate()
 else:prepare()
