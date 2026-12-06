import os,sys,json,time,hashlib,urllib.request,concurrent.futures,importlib.util
from pathlib import Path
from asc_api import api
root=Path(__file__).resolve().parents[2]/'artifacts/flags-store-dec03'
version=json.loads((root/'asc-version.json').read_text())['id']
locs=api('appStoreVersions/'+version+'/appStoreVersionLocalizations?limit=200')['data']
formats={'APP_IPHONE_67':'iphone','APP_IPHONE_61':'iphone-medium','APP_IPAD_PRO_3GEN_129':'ipad'}
if os.environ.get('ONLY_FORMATS'):formats={k:v for k,v in formats.items() if k in os.environ['ONLY_FORMATS'].split(',')}
mapping={'en-US':'en','es-ES':'es','fr-FR':'fr','de-DE':'de','nl-NL':'nl','ar-SA':'ar','bn-BD':'bn','ta-IN':'ta','te-IN':'te','zh-Hans':'zh'}
selected=set(sys.argv[1:]);locs=[l for l in locs if not selected or l['attributes']['locale'] in selected]
def work(l):
 locale=l['attributes']['locale'];lang=mapping.get(locale,locale);paths={kind:[root/lang/fmt/f'{i:02}.png' for i in range(1,11)] for kind,fmt in formats.items()}
 for files in paths.values():
  for p in files:
   assert p.exists() and p.stat().st_size>10000,str(p)
 sets=api('appStoreVersionLocalizations/'+l['id']+'/appScreenshotSets?limit=200')['data'];existing={s['attributes']['screenshotDisplayType']:s for s in sets}
 backup=root/'asc-backup';backup.mkdir(exist_ok=True)
 if not (backup/(locale+'.json')).exists():
  previous=[]
  for s in sets:previous.append({'set':s,'screenshots':api('appScreenshotSets/'+s['id']+'/appScreenshots?limit=200')['data']})
  (backup/(locale+'.json')).write_text(json.dumps(previous,indent=2))
 report=[]
 for kind,files in paths.items():
  s=existing.get(kind)
  if s is None:s=api('appScreenshotSets','POST',{'data':{'type':'appScreenshotSets','attributes':{'screenshotDisplayType':kind},'relationships':{'appStoreVersionLocalization':{'data':{'type':'appStoreVersionLocalizations','id':l['id']}}}}})['data']
  sid=s['id'];old=api('appScreenshotSets/'+sid+'/appScreenshots?limit=200')['data'];desired={p.name:hashlib.md5(p.read_bytes()).hexdigest() for p in files}
  if len(old)==10 and [x['attributes']['fileName'] for x in old]==[p.name for p in files] and all(i['attributes'].get('sourceFileChecksum')==desired.get(i['attributes']['fileName']) and i['attributes']['assetDeliveryState']['state']=='COMPLETE' for i in old):
   report.append({'type':kind,'count':10,'verified':True});continue
  # Only mutate this editable draft after all 10 replacement files have passed preflight.
  keep={i['attributes']['fileName']:i for i in old if i['attributes'].get('sourceFileChecksum')==desired.get(i['attributes']['fileName']) and i['attributes']['assetDeliveryState']['state']=='COMPLETE'}
  keep_ids={i['id'] for i in keep.values()}
  for i in old:
   if i['id'] not in keep_ids:api('appScreenshots/'+i['id'],'DELETE')
  ids=[]
  for p in files:
   if p.name in keep:
    ids.append(keep[p.name]['id']);continue
   data=p.read_bytes();r=api('appScreenshots','POST',{'data':{'type':'appScreenshots','attributes':{'fileName':p.name,'fileSize':len(data)},'relationships':{'appScreenshotSet':{'data':{'type':'appScreenshotSets','id':sid}}}}})['data'];iid=r['id']
   for op in r['attributes']['uploadOperations']:
    headers={h['name']:h['value'] for h in op['requestHeaders']};chunk=data[op['offset']:op['offset']+op['length']]
    for attempt in range(3):
     try:
      with urllib.request.urlopen(urllib.request.Request(op['url'],data=chunk,headers=headers,method=op['method']),timeout=90) as response:response.read()
      break
     except Exception:
      if attempt==2:raise RuntimeError('Asset transfer failed '+locale+'/'+kind+'/'+p.name)
      time.sleep(2)
   api('appScreenshots/'+iid,'PATCH',{'data':{'type':'appScreenshots','id':iid,'attributes':{'uploaded':True,'sourceFileChecksum':hashlib.md5(data).hexdigest()}}});ids.append(iid)
  api('appScreenshotSets/'+sid+'/relationships/appScreenshots','PATCH',{'data':[{'type':'appScreenshots','id':i} for i in ids]})
  for attempt in range(30):
   current=api('appScreenshotSets/'+sid+'/appScreenshots?limit=200')['data']
   if any(x['attributes']['assetDeliveryState']['state']=='FAILED' for x in current):raise RuntimeError('Apple screenshot processing failed '+locale+'/'+kind)
   if len(current)==10 and all(x['attributes']['assetDeliveryState']['state']=='COMPLETE' and x['attributes']['sourceFileChecksum']==desired[x['attributes']['fileName']] for x in current):break
   time.sleep(5)
  else:raise RuntimeError('Screenshot processing timeout '+locale+'/'+kind)
  assert [x['id'] for x in current]==ids,'Screenshot order mismatch'
  report.append({'type':kind,'count':10,'verified':True});print(locale,kind,'10 complete',flush=True)
 out=root/'asc-verified';out.mkdir(exist_ok=True);(out/(locale+'.json')).write_text(json.dumps(report,indent=2));return locale
if __name__=='__main__':
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
  for locale in pool.map(work,locs):print('VERIFIED',locale,flush=True)
