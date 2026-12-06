"""Build attributed, country-specific reading cards and anthem histories from Wikimedia.
Lyrics are linked to the source, never substituted with invented or generic text.
"""
from collect_media import *
ident=json.load(open(OUT/'country-identities.json'))
countries=json.load(open(OUT/'country-entities.json'))
credits=json.load(open(OUT/'anthem-attribution.json'))
anthem_ids={}
for code, record in ident.items():
 entity=countries.get(record.get('id'),{})
 statements=[v for v in entity.get('claims',{}).get('P85',[]) if v.get('rank')!='deprecated' and not v.get('qualifiers',{}).get('P582')]
 preferred=[v for v in statements if v.get('rank')=='preferred']
 vals=[v['mainsnak']['datavalue']['value'] for v in (preferred or statements) if v['mainsnak'].get('datavalue')]
 if not vals and code in credits:
  parent=credits[code].get('sharedNationalAnthemOf')
  vals=values(countries.get(ident.get(parent,{}).get('id'),{}),'P85')
 if vals:anthem_ids[code]=vals[0]['id']
# Explicit current-anthem pages for countries without a usable P85 statement.
missing_titles={'IE':'Amhrán na bhFiann','PT':'A Portuguesa','FM':'Patriots of Micronesia','MX':'Himno Nacional Mexicano','MW':'Mulungu dalitsa Malaŵi','EH':'Yā Banīy As-Saharā','PN':'God Save the King'}
for code,title in missing_titles.items():
 pages=api('en.wikipedia.org',action='query',titles=title,redirects=1,prop='pageprops')['query']['pages']
 q=next(iter(pages.values())).get('pageprops',{}).get('wikibase_item')
 if q:anthem_ids[code]=q
ids=list(set(anthem_ids.values()))
links={}
for start in range(0,len(ids),40):
 links.update(api('www.wikidata.org',action='wbgetentities',ids='|'.join(ids[start:start+40]),props='sitelinks|labels',languages='en|ru|uk',sitefilter='enwiki|ruwiki|ukwiki')['entities'])
result={c:{'facts':{},'anthems':{}} for c in ident}
for lang in ['en','ru','uk']:
 stories=json.load(open(OUT/'learning-country-stories.json'))
 titles={c:urllib.parse.unquote((stories.get(c,{}).get(lang) or {}).get('url','').split('/wiki/')[-1]) for c in ident}
 anthems={c:links.get(q,{}).get('sitelinks',{}).get(lang+'wiki',{}).get('title') for c,q in anthem_ids.items()}
 names=list(set([x for x in titles.values() if x]+[x for x in anthems.values() if x]));texts={}
 for start in range(0,len(names),15):
  try:
   pages=api(lang+'.wikipedia.org',action='query',titles='|'.join(names[start:start+15]),prop='extracts',exintro=1,explaintext=1,exlimit='max')['query']['pages']
   for page in pages.values():
    raw=page.get('extract','').strip()
    if raw:texts[page['title']]={'text':raw,'url':'https://'+lang+'.wikipedia.org/wiki/'+urllib.parse.quote(page['title'])}
  except Exception as e: print(lang,start,e,flush=True)
 for c,title in titles.items():
  entry=texts.get(title.replace('_',' ')) or texts.get(title)
  if entry:
   # Whole sentences only; skip pronunciation-heavy opening and transient rankings.
   text=entry['text']
   # Avoid pronunciation/official-name lead fragments and abbreviation-based splits.
   text=re.sub(r'\([^()]*\)','',text)
   text=re.sub(r'\b(ст|р|тис|млн|млрд|англ|порт|фр|лат|нім|т|н|до|e|g|i|U|S)\.',lambda m:m[0].replace('.','∯'),text)
   sentences=re.split(r'(?<=[.!?])\s+(?=[А-ЯІЇЄҐA-Z])',text.replace('\n',' '))
   facts=[re.sub(r'\s+',' ',s).replace('∯','.').strip() for s in sentences if 70<len(s)<460 and not any(x in s for x in ['pronounced','pronunciation','[',']','(',')',';'])]
   result[c]['facts'][lang]={'items':facts[1:4] if len(facts)>3 else facts[:3],'url':entry['url']}
 for c,title in anthems.items():
  entry=texts.get(title)
  if entry:
   text=entry['text'];sentences=re.split(r'(?<=[.!?])\s+',text)
   summary=' '.join(sentences[:3]);summary=summary[:1100].rsplit(' ',1)[0]+'…' if len(summary)>1100 else summary
   result[c]['anthems'][lang]={'title':title,'text':summary,'url':entry['url']}
 print(lang,'facts',sum(bool(v['facts'].get(lang,{}).get('items')) for v in result.values()),'anthems',sum(lang in v['anthems'] for v in result.values()),flush=True)
 (OUT/'learning-details.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
# Keep source attribution alongside every text.
for dest in [ROOT/'World Arena. Flags/Resources/learning-details.json',ROOT/'web/public/data/learning-details.json']:
 dest.write_text(json.dumps(result,ensure_ascii=False,indent=2))
