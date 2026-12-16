"""Bounded second-opinion transcription for ambiguous local ASR, not human listening."""
import os,json,re,uuid,urllib.request,urllib.error,hashlib,sys
from pathlib import Path
R=Path(__file__).resolve().parent
settings=R.parent/'speech.local.json'
project=os.environ.get('OPENAI_PROJECT_ID') or json.loads(settings.read_text())['project']
key=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',(R.parent/'.env.local').read_text(),re.M).group(1).strip().strip('\"\'')
for ident in sys.argv[1:]:
 audio=R/'audio'/(ident+'.wav');out=R/'qa'/(ident+'-second-transcript.json');h=hashlib.sha256(audio.read_bytes()).hexdigest()
 if out.exists() and json.loads(out.read_text()).get('audio_sha256')==h:continue
 boundary='WorldArena'+uuid.uuid4().hex;parts=[]
 for name,value in [('model','gpt-4o-transcribe'),('language','ru' if ident.endswith('RU') else 'en'),('response_format','json')]:
  parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n{value}\r\n'.encode())
 parts.append(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{audio.name}"\r\nContent-Type: audio/wav\r\n\r\n'.encode()+audio.read_bytes()+b'\r\n')
 parts.append(f'--{boundary}--\r\n'.encode())
 req=urllib.request.Request('https://api.openai.com/v1/audio/transcriptions',data=b''.join(parts),headers={'Authorization':'Bearer '+key,'OpenAI-Project':project,'Content-Type':'multipart/form-data; boundary='+boundary})
 try:
  with urllib.request.urlopen(req,timeout=60) as res:result=json.load(res);rid=res.headers.get('x-request-id')
 except Exception as e:
  print(ident,'transcription unavailable',type(e).__name__,flush=True);break
 d={'id':ident,'audio_sha256':h,'model':'gpt-4o-transcribe','request_id':rid,'text':result.get('text'),'usage':result.get('usage'),'human_listening':False}
 out.write_text(json.dumps(d,ensure_ascii=False,indent=2));print(ident,d['text'],flush=True)
