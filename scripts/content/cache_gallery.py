from collect_media import *
from PIL import Image
import io
MEDIA=OUT/'country-media';MEDIA.mkdir(exist_ok=True)
source=OUT/'learning-gallery.json';data=json.load(open(source));fail=[]
# Curated culture image comes from the real Khan el-Khalili market article.
if not any(p['type']=='culture' for p in data.get('EG',[])):
 from build_gallery import article_photo,photo
 filename,story,article=article_photo('Khan el-Khalili');p=photo(filename,'culture','Khan el-Khalili',story,article) if filename else None
 if p:data['EG'].append(p)
translations={'Coat of arms':{'ru':'Государственный герб','uk':'Державний герб'},'Giza pyramid complex':{'ru':'Пирамиды Гизы','uk':'Піраміди Гізи'},'Abu Simbel':{'ru':'Храмы Абу-Симбела','uk':'Храми Абу-Сімбела'},'White Desert National Park':{'ru':'Национальный парк «Белая пустыня»','uk':'Національний парк «Біла пустеля»'},'Khan el-Khalili':{'ru':'Базар Хан-эль-Халили','uk':'Базар Хан-ель-Халілі'},'Mount Fuji':{'ru':'Гора Фудзи','uk':'Гора Фудзі'},'Amalfi Coast':{'ru':'Амальфитанское побережье','uk':'Амальфітанське узбережжя'}}
stories={'Giza pyramid complex':{'ru':'На плато Гиза стоят пирамиды Хеопса, Хефрена и Микерина, а также Большой сфинкс. Великая пирамида — единственное из семи чудес древнего мира, сохранившееся до наших дней.','uk':'На плато Гіза стоять піраміди Хеопса, Хефрена й Мікерина, а також Великий сфінкс. Велика піраміда — єдине із семи чудес стародавнього світу, що збереглося до наших днів.'},'Abu Simbel':{'ru':'Два храма вырублены в скале во времена Рамсеса II. В 1960-х годах комплекс перенесли на более высокое место, чтобы спасти от вод озера Насер.','uk':'Два храми вирубані в скелі за часів Рамсеса II. У 1960-х роках комплекс перенесли вище, щоб урятувати від вод озера Насер.'},'White Desert National Park':{'ru':'Белые меловые скалы среди песков созданы эрозией. Пустыня находится в районе оазиса Фарафра; её необычные формы напоминают грибы и башни.','uk':'Білі крейдяні скелі серед пісків утворилися внаслідок ерозії. Пустеля розташована біля оази Фарафра; її незвичайні форми нагадують гриби й вежі.'},'Khan el-Khalili':{'ru':'Исторический базар в старом Каире — место ремесленных мастерских, торговли и традиционных кофеен. Его история начинается в XIV веке.','uk':'Історичний базар у старому Каїрі — місце ремісничих майстерень, торгівлі й традиційних кав’ярень. Його історія починається у XIV столітті.'}}
def download(item):
 code,p=item;url=p['imageURL'];key=hashlib.sha256(p['id'].encode()).hexdigest()[:18]+'.jpg';target=MEDIA/key
 try:
  if not target.exists():
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=45) as f:raw=f.read()
   img=Image.open(io.BytesIO(raw));img.thumbnail((960,960));canvas=Image.new('RGB',img.size,'white')
   if 'A' in img.getbands():canvas.paste(img,mask=img.getchannel('A'))
   else:canvas.paste(img.convert('RGB'))
   canvas.save(target,quality=84,optimize=True)
  p['originalImageURL']=url;p['imageURL']='https://flags.worldarena.games/country-media/'+key
  p['localizedTitles']=translations.get(p['title']);p['localizedStories']=stories.get(p['title'])
  return True
 except Exception as e:fail.append({'code':code,'title':p['title'],'error':str(e)});return False
jobs=[(c,p) for c,ps in data.items() for p in ps]
with concurrent.futures.ThreadPoolExecutor(max_workers=2) as ex:
 for i,ok in enumerate(ex.map(download,jobs)):
  if i%25==0:print(i,len(jobs),'failures',len(fail),flush=True)
(OUT/'learning-gallery-hosted.json').write_text(json.dumps(data,ensure_ascii=False,indent=2));(OUT/'gallery-download-failures.json').write_text(json.dumps(fail,indent=2));print('DONE',len(jobs),len(fail),flush=True)
