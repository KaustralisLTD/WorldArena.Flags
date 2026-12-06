import json,hashlib,concurrent.futures
from pathlib import Path
from asc_api import api
root=Path(__file__).resolve().parents[2]/'artifacts/flags-store-dec03'
version=json.loads((root/'asc-version.json').read_text())['id']
formats={'APP_IPHONE_67':'iphone','APP_IPHONE_61':'iphone-medium','APP_IPAD_PRO_3GEN_129':'ipad'}
mapping={'en-US':'en','es-ES':'es','fr-FR':'fr','de-DE':'de','nl-NL':'nl','ar-SA':'ar','bn-BD':'bn','ta-IN':'ta','te-IN':'te','zh-Hans':'zh'}
locs=api('appStoreVersions/'+version+'/appStoreVersionLocalizations?limit=200')['data']
def check(l):
 locale=l['attributes']['locale'];lang=mapping.get(locale,locale);sets={s['attributes']['screenshotDisplayType']:s for s in api('appStoreVersionLocalizations/'+l['id']+'/appScreenshotSets?limit=200')['data']};out=[]
 for kind,fmt in formats.items():
  assert kind in sets,(locale,kind,'missing set')
  images=api('appScreenshotSets/'+sets[kind]['id']+'/appScreenshots?limit=200')['data']
  assert len(images)==10,(locale,kind,len(images))
  for i,item in enumerate(images,1):
   a=item['attributes'];p=root/lang/fmt/f'{i:02}.png'
   assert a['fileName']==p.name,(locale,kind,'wrong order',i)
   assert a['assetDeliveryState']['state']=='COMPLETE',(locale,kind,a['assetDeliveryState'])
   assert a['sourceFileChecksum']==hashlib.md5(p.read_bytes()).hexdigest(),(locale,kind,'checksum')
  out.append({'displayType':kind,'count':10,'complete':True})
 print('Verified all formats',locale,flush=True);return {'locale':locale,'sets':out}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:results=list(pool.map(check,locs))
v=api('appStoreVersions/'+version)['data']['attributes'];assert v['appStoreState']=='PREPARE_FOR_SUBMISSION',v['appStoreState']
report={'version':v['versionString'],'state':v['appStoreState'],'locales':len(results),'sets':sum(len(l['sets']) for l in results),'screenshots':sum(s['count'] for l in results for s in l['sets']),'results':results}
(root/'asc-final-verification.json').write_text(json.dumps(report,indent=2));print(json.dumps({k:v for k,v in report.items() if k!='results'}))
