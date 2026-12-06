from collect_media import *
ident=json.load(open(OUT/'country-identities.json'));ids=[x['id'] for x in ident.values() if x.get('id')];links={}
for i in range(0,len(ids),40):
 links.update(api('www.wikidata.org',action='wbgetentities',ids='|'.join(ids[i:i+40]),props='sitelinks',sitefilter='enwiki|ruwiki|ukwiki')['entities']);time.sleep(1)
result={c:{} for c in ident}
for lang in ['en','ru','uk']:
 names={r['id']:links.get(r['id'],{}).get('sitelinks',{}).get(lang+'wiki',{}).get('title') for r in ident.values() if r.get('id')};names={k:v for k,v in names.items() if v};allnames=list(names.values());texts={}
 for i in range(0,len(allnames),15):
  try:
   pages=api(lang+'.wikipedia.org',action='query',titles='|'.join(allnames[i:i+15]),prop='extracts',exintro=1,explaintext=1,exchars=650,exlimit='max')['query']['pages']
   for p in pages.values():
    text=p.get('extract','').strip();text=text[:650].rsplit(' ',1)[0].rstrip('.')+'…' if len(text)>650 else text
    if text:texts[p['title']]={'text':text,'url':'https://'+lang+'.wikipedia.org/wiki/'+urllib.parse.quote(p['title'])}
  except Exception as e:print(lang,i,str(e),flush=True)
  time.sleep(1.5)
 for c,r in ident.items():
  title=names.get(r.get('id'));v=texts.get(title)
  if v:result[c][lang]=v
 print(lang,sum(lang in r for r in result.values()),flush=True)
 (OUT/'learning-country-stories.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
