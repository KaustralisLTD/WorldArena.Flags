import json,urllib.request,urllib.parse,time,hashlib,re,concurrent.futures
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]; OUT=ROOT/'artifacts/content-refresh'; OUT.mkdir(exist_ok=True)
CACHE=OUT/'cache';CACHE.mkdir(exist_ok=True)
UA='WorldArenaFlags/8.0 (https://flags.worldarena.games; educational country media)'
def api(host,**args):
 args['format']='json';url='https://'+host+'/w/api.php?'+urllib.parse.urlencode(args);p=CACHE/(hashlib.sha256(url.encode()).hexdigest()+'.json')
 if p.exists():return json.loads(p.read_text())
 for attempt in range(3):
  try:
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=35) as f:r=json.load(f)
   if 'error' in r:raise ValueError(r['error'])
   p.write_text(json.dumps(r));return r
  except Exception:
   if attempt==2:raise
   time.sleep(2+attempt*2)
def values(entity,prop):
 return [x.get('mainsnak',{}).get('datavalue',{}).get('value') for x in entity.get('claims',{}).get(prop,[]) if x.get('rank')!='deprecated' and x.get('mainsnak',{}).get('datavalue')]
def entities(ids):
 r={}
 for i in range(0,len(ids),40):r.update(api('www.wikidata.org',action='wbgetentities',ids='|'.join(ids[i:i+40]),props='claims|labels',languages='en')['entities'])
 return r
def fileinfo(filename):
 pages=api('commons.wikimedia.org',action='query',titles='File:'+filename,prop='imageinfo',iiprop='url|extmetadata',iiurlwidth='960')['query']['pages']
 for p in pages.values():
  if p.get('imageinfo'):return p['imageinfo'][0]
 return None
def clean(s):return re.sub('<[^>]+>','',s or '')
if __name__=='__main__':
 countries=json.load(open(ROOT/'World Arena. Flags/Resources/game_countries.json'))
 overrides={'GE':'Georgia (country)','CG':'Republic of the Congo','CD':'Democratic Republic of the Congo','KR':'South Korea','KP':'North Korea','VA':'Vatican City','SH':'Saint Helena, Ascension and Tristan da Cunha','BQ':'Caribbean Netherlands','MF':'Collectivity of Saint Martin','VI':'United States Virgin Islands','VG':'British Virgin Islands','CC':'Cocos (Keeling) Islands','XK':'Kosovo','TW':'Taiwan'}
 def identify(c):
  code=c['flags']['png'].split('/')[-1].split('.')[0].upper();name=overrides.get(code,c['name']['common'])
  try:
   p=api('en.wikipedia.org',action='query',titles=name,redirects=1,prop='pageprops|pageimages',piprop='original')['query']['pages'];page=next(iter(p.values()));return code,{'name':name,'id':page.get('pageprops',{}).get('wikibase_item'),'image':page.get('original',{}).get('source'),'article':'https://en.wikipedia.org/wiki/'+urllib.parse.quote(page.get('title',name))}
  except Exception as e:return code,{'name':name,'error':str(e)}
 with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:records=dict(ex.map(identify,countries))
 (OUT/'country-identities.json').write_text(json.dumps(records,indent=2));print('identified',sum(bool(r.get('id')) for r in records.values()),flush=True)
 ids=list({r['id'] for r in records.values() if r.get('id')});ent=entities(ids);(OUT/'country-entities.json').write_text(json.dumps(ent));missing=json.load(open(ROOT/'artifacts/learning-oct13/anthem-audit.json'))['missingCodes']
 anthems={c:[v['id'] for v in values(ent.get(records[c].get('id'),{}),'P85') if isinstance(v,dict)] for c in missing}
 ae=entities(list({x for v in anthems.values() for x in v}));(OUT/'anthem-entities.json').write_text(json.dumps(ae))
 report={c:[{'id':a,'name':ae[a].get('labels',{}).get('en',{}).get('value'),'audio':values(ae[a],'P51')} for a in names] for c,names in anthems.items()}
 (OUT/'missing-anthems-sources.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2),flush=True)
