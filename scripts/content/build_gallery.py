from collect_media import *
ident=json.load(open(OUT/'country-identities.json')); ent=json.load(open(OUT/'country-entities.json'))
# Recover rate-limited identities in a single batch, with a conservative request rate.
missing={c:r for c,r in ident.items() if not r.get('id')}
if missing:
 pages=api('en.wikipedia.org',action='query',titles='|'.join(r['name'] for r in missing.values()),redirects=1,prop='pageprops')['query']['pages']
 for c,r in missing.items():
  p=next((p for p in pages.values() if p.get('title','').lower()==r['name'].lower()),None)
  if p and p.get('pageprops',{}).get('wikibase_item'):r['id']=p['pageprops']['wikibase_item'];r['article']='https://en.wikipedia.org/wiki/'+urllib.parse.quote(p['title'])
 ent.update(entities([r['id'] for r in missing.values() if r.get('id')]))
 (OUT/'country-identities.json').write_text(json.dumps(ident));(OUT/'country-entities.json').write_text(json.dumps(ent))
capids=list({v['id'] for r in ent.values() for v in values(r,'P36') if isinstance(v,dict)})
cap=entities(capids)
curated={'EG':[('Giza pyramid complex','landmark'),('Abu Simbel','landmark'),('White Desert National Park','nature'),('Tanoura','culture')], 'JP':[('Mount Fuji','nature'),('Fushimi Inari-taisha','culture')], 'IT':[('Amalfi Coast','nature'),('Colosseum','landmark')], 'FR':[('Eiffel Tower','landmark'),('Mont-Saint-Michel','culture')], 'US':[('Grand Canyon','nature'),('Statue of Liberty','landmark')], 'UA':[('Carpathian Mountains','nature'),('Saint Sophia Cathedral, Kyiv','culture')], 'GB':[('Stonehenge','landmark'),('Lake District','nature')], 'ES':[('Sagrada Família','landmark'),('Alhambra','culture')], 'GR':[('Acropolis of Athens','landmark'),('Santorini','nature')], 'TR':[('Cappadocia','nature'),('Hagia Sophia','culture')], 'CN':[('Great Wall of China','landmark'),('Guilin','nature')], 'IN':[('Taj Mahal','landmark'),('Holi','culture')], 'BR':[('Christ the Redeemer (statue)','landmark'),('Iguazu Falls','nature')], 'AU':[('Uluru','nature'),('Sydney Opera House','landmark')], 'CA':[('Banff National Park','nature'),('Old Quebec','culture')], 'DE':[('Neuschwanstein Castle','landmark'),('Black Forest','nature')], 'MA':[('Aït Benhaddou','culture'),('Erg Chebbi','nature')], 'MX':[('Chichen Itza','landmark'),('Day of the Dead','culture')], 'TH':[('Wat Arun','landmark'),('Khao Sok National Park','nature')], 'ZA':[('Table Mountain','nature'),('Robben Island','culture')]}
# All photos are Commons files with per-file author/license, never invented URLs.
def article_photo(title):
 p=next(iter(api('en.wikipedia.org',action='query',titles=title,redirects=1,prop='pageimages|extracts',piprop='name',exintro=1,explaintext=1,exchars=550)['query']['pages'].values()))
 return p.get('pageimage'),p.get('extract','').rsplit(' ',1)[0].rstrip('.')+'…', 'https://en.wikipedia.org/wiki/'+urllib.parse.quote(p.get('title',title))
def photo(filename,kind,title=None,story='',article=None):
 info=fileinfo(filename)
 if not info:return None
 m=info.get('extmetadata',{});lic=m.get('LicenseShortName',{}).get('value')
 if not lic:return None
 return {'id':filename,'type':kind,'title':title or filename.rsplit('.',1)[0], 'description':clean(m.get('Artist',{}).get('value','Wikimedia Commons'))+' · '+lic,'imageURL':info.get('thumburl',info['url']),'localImage':'','sourceURL':info['descriptionurl'],'story':story,'articleURL':article}
result={};dest=OUT/'learning-gallery.json'
if dest.exists():result=json.load(open(dest))
# Priority countries first for a usable preview while the rest of the catalog is collected.
for code in list(curated)+[c for c in ident if c not in curated]:
 if code in result:continue
 r=ident[code];e=ent.get(r.get('id'),{});items=[]
 try:
  for filename in values(e,'P94')[:1]:
   p=photo(filename,'coat_of_arms','Coat of arms')
   if p:items.append(p)
  for title,kind in curated.get(code,[]):
   filename,story,article=article_photo(title)
   if filename:
    p=photo(filename,kind,title,story,article)
    if p:items.append(p)
   time.sleep(1)
  if not curated.get(code):
   # Country landscape or montage, and its real capital city.
   for filename in values(e,'P18')[:1]:
    if not any(x in filename.lower() for x in ['flag','orthographic','map','coat of']):
     p=photo(filename,'nature',r['name'])
     if p:items.append(p)
   for cid in values(e,'P36')[:1]:
    ce=cap.get(cid['id'],{});title=ce.get('labels',{}).get('en',{}).get('value','Capital')
    for filename in values(ce,'P18')[:1]:
     p=photo(filename,'landmark',title)
     if p:items.append(p)
  result[code]=items;dest.write_text(json.dumps(result,ensure_ascii=False,indent=2));print(code,len(items),flush=True)
 except Exception as ex:print(code,'FAIL',str(ex),flush=True)
 time.sleep(1)
