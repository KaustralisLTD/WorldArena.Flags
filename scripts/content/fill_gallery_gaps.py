from collect_media import *
from PIL import Image
import io
p=OUT/'learning-gallery-hosted.json';data=json.load(open(p))
for code,title,kind in [('FM','Nan Madol','landmark'),('FM','Pohnpei','nature'),('SJ','Svalbard','nature'),('SJ','Longyearbyen','landmark')]:
 page=next(iter(api('en.wikipedia.org',action='query',titles=title,redirects=1,prop='pageimages|extracts',piprop='name',exintro=1,explaintext=1,exchars=550)['query']['pages'].values()))
 name=page.get('pageimage');info=fileinfo(name) if name else None
 if not info:print(code,'MISSING',title);continue
 m=info['extmetadata'];lic=m.get('LicenseShortName',{}).get('value');assert lic
 url=info.get('thumburl',info['url']);key=hashlib.sha256(name.encode()).hexdigest()[:18]+'.jpg'
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=45) as f:raw=f.read()
 im=Image.open(io.BytesIO(raw)).convert('RGB');im.thumbnail((960,960));im.save(OUT/'country-media'/key,quality=84,optimize=True)
 data[code].append({'id':name,'type':kind,'title':title,'description':clean(m.get('Artist',{}).get('value'))+' · '+lic,'imageURL':'https://flags.worldarena.games/country-media/'+key,'localImage':'','sourceURL':info['descriptionurl'],'story':page.get('extract',''),'articleURL':'https://en.wikipedia.org/wiki/'+urllib.parse.quote(title)})
 print(code,title,flush=True);time.sleep(1)
p.write_text(json.dumps(data,ensure_ascii=False,indent=2))
