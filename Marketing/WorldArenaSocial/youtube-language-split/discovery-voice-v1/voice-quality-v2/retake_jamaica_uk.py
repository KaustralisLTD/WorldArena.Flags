"""Shorter Ukrainian Jamaica take, without speeding up the selected Cedar voice."""
import json,re,urllib.request
from pathlib import Path
from generate_samples import ENV,PROJECT,save
from produce_batch import STYLE,probe
R=Path(__file__).resolve().parent
segments=['Прапор без червоного й білого?','І синього теж немає. Вгадаєш країну?','Ямайка. Зелений, чорний і золотий.','Золотий діагональний хрест. Зелені трикутники вгорі й унизу, чорні — з боків.','Який колір допоміг першим? Ще квізи — на каналі.']
f=R/'audio/DiscoveryCedarJamaicaUK-retake1.wav'
if f.exists():raise SystemExit('Retake exists; do not repeat')
pending=f.with_suffix('.pending.json')
if pending.exists():raise SystemExit('Retake request already attempted; inspect before repeating')
key=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',ENV.read_text(),re.M).group(1).strip().strip('\"\'')
request={'model':'gpt-4o-mini-tts','voice':'cedar','input':' '.join(segments),'response_format':'wav','instructions':'Speak in natural native Ukrainian, with authentic pronunciation and word stress. '+STYLE}
save(pending,{'status':'started','reason':'Original natural take exceeded 30 seconds; shorten script, not speech speed.'})
req=urllib.request.Request('https://api.openai.com/v1/audio/speech',data=json.dumps(request).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key,'OpenAI-Project':PROJECT})
try:
    with urllib.request.urlopen(req,timeout=150) as response:raw=response.read();rid=response.headers.get('x-request-id')
except Exception:raise SystemExit('Retake interrupted; inspect before retrying') from None
f.write_bytes(raw);seconds=float(probe(f)['format']['duration'])
save(f.with_suffix('.json'),{'request':request,'request_id':rid,'segments':segments,'seconds':seconds,'source_id':'DiscoveryVoiceJamaicaUK'})
save(pending,{'status':'completed','seconds':seconds})
print(json.dumps({'retake':'JamaicaUK','seconds':seconds}),flush=True)
