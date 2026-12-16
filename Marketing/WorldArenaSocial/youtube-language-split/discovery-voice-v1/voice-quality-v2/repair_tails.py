import json,re,urllib.request,hashlib,shutil
from pathlib import Path
from generate_samples import ENV,PROJECT,save
from produce_batch import STYLE,LANG,probe,run,FF,R
TAILS={'BorderRU':('ru','Покажи ему эту карту.'),'BorderES':('es','Enséñale este mapa.'),'BledES':('es','Prueba otro país desde nuestro canal.'),'NameEN':('en','Leave your country’s local name below.'),'LatitudeEN':('en','Share this with your geography rival.'),'LatitudeUK':('uk','Покажи другові.')}
key=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',ENV.read_text(),re.M).group(1).strip().strip('\"\'')
for suffix,(lang,line) in TAILS.items():
 ident='DiscoveryCedar'+suffix;f=R/'audio'/(ident+'-cta.wav');pending=f.with_suffix('.pending.json')
 if f.exists() and f.with_suffix('.json').exists():continue
 if pending.exists():raise SystemExit('Unconfirmed prior request: '+ident)
 request={'model':'gpt-4o-mini-tts','voice':'cedar','input':line,'response_format':'wav','instructions':f'Speak this complete closing line in natural native {LANG[lang]}. Warm, conversational geography presenter, concise soft invitation. Say every word, no additions. Same calm but engaging tone as a short educational quiz. Natural connected phrasing, not theatrical. Finish the final word clearly.'}
 save(pending,{'status':'started','reason':'Restore omitted closing line'})
 req=urllib.request.Request('https://api.openai.com/v1/audio/speech',data=json.dumps(request).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key,'OpenAI-Project':PROJECT})
 try:
  with urllib.request.urlopen(req,timeout=150) as response:raw=response.read();rid=response.headers.get('x-request-id')
 except Exception:raise SystemExit('Request interrupted; inspect pending before retry: '+ident) from None
 f.write_bytes(raw);sec=float(probe(f)['format']['duration']);save(f.with_suffix('.json'),{'request':request,'request_id':rid,'seconds':sec,'sha256':hashlib.sha256(raw).hexdigest()});save(pending,{'status':'completed'})
 print(json.dumps({'id':ident,'cta_seconds':sec}),flush=True)
