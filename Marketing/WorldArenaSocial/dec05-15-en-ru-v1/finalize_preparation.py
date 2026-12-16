from pathlib import Path
import json,html,hashlib,collections,datetime
R=Path(__file__).resolve().parent
rows=json.loads((R/'scripts.json').read_text())
extra={
'Dragon':['https://en.wikipedia.org/wiki/Flag_of_Bhutan'],
'BudaPest':['https://whc.unesco.org/en/list/400/','https://www.budapestinfo.hu/storage/files/4NTv8aOboKzWqGh0uJpYt8R8AtckZ4VDKOJSJtQB.pdf'],
'Quito':['https://patrimonio.quito.gob.ec/wp-content/uploads/2024/08/Expediente_candidatura_1978.pdf'],
'Suez':['https://www.suezcanal.gov.eg/English/About/SuezCanal/Pages/AboutSuezCanal.aspx'],
'Victoria':['https://www.eac.int/index.php?Itemid=&id=169&option=com_content&view=article','https://en.wikipedia.org/wiki/Lake_Victoria'],
'Vatican':['https://whc.unesco.org/en/list/286'],
'IndiaSeas':['https://iioe-2.incois.gov.in/site/services/rimes.jsp'],
'Astana':['https://www.gov.kz/org/mfa-tbilisi/press/news/details/427380?lang=en'],
'LisbonWest':['https://en.wikipedia.org/wiki/London'],
'OsloWest':['https://en.wikipedia.org/wiki/Stockholm'],
'PragueVienna':['https://en.wikipedia.org/wiki/Prague'],
'Seoul':['https://en.wikipedia.org/wiki/Pyongyang'],
'OffCentre':['https://www.bssnews.net/news/341918']}
for m in rows:
 m['sources']+=extra.get(m['topic'],[])
 m['script_sha256']=hashlib.sha256(m['voiceover'].encode()).hexdigest()
 m['fact_check_status']='reviewed_core_claims';m['publication_status']='not_uploaded';m['ready_to_publish']=False
(R/'scripts.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
existing=[]
for p in R.parent.rglob('scripts.json'):
 if p==R/'scripts.json':continue
 try:
  obj=json.loads(p.read_text())
  if isinstance(obj,list):existing += [(p,x) for x in obj if isinstance(x,dict) and x.get('voiceover')]
 except (ValueError,OSError):pass
matches=[]
for m in rows:
 for p,x in existing:
  if m['voiceover'].strip()==x['voiceover'].strip():matches.append({'id':m['id'],'source':str(p),'source_id':x.get('id')})
counts=collections.Counter((m['proposed_at'][:10],m['lang']) for m in rows)
assert len(rows)==66 and len({m['id'] for m in rows})==66 and all(n==3 for n in counts.values()) and not matches
research={
'observed_on':'2026-12-01','scope':'Historical million-view Shorts accepted by user; not a last-30-days leaderboard','no_retention_access':True,
'examples':[
{'title':'Guess The Pixel Art Flag #shorts','creator':'JackSucksAtGeography','url':'https://www.youtube.com/watch?v=EILZogtONHc','views':12438659,'published':'2023-07-25','verification':'native expanded video details','mechanism':'Viewer guesses from incomplete visual evidence; successive reveal and correction.','evidence':'research/pixel-flag-native.txt'},
{'title':'Why Animals Don’t Cross This Invisible Border','creator':'GeoGlobeTales','url':'https://www.youtube.com/watch?v=O96MiXxXz6k','views':30445209,'published':'2024-09-01','verification':'native expanded video details','mechanism':'Unexpected boundary creates a why-question, answered with an animated spatial explanation.','accuracy_note':'Do not reuse absolute animal-crossing claims; performance is not fact-checking.','evidence':'research/wallace-native.txt'},
{'title':'One Highway for the Entire World?','url':'https://www.youtube.com/shorts/UTk6fkv-YVk','views_display':'7.5 million','verification':'rounded count in native YouTube search, not full detail audit'},
{'title':'Why Chile Is So Long & So Thin','url':'https://www.youtube.com/shorts/mB1U5W8nwTg','views_display':'35 million','verification':'rounded count in native YouTube search, not full detail audit'},
{'title':'Why NO Bridge Between Europe and Africa','url':'https://www.youtube.com/shorts/yMplWGXdA3Q','views_display':'28 million','verification':'rounded count in native YouTube search, not full detail audit'}],
'editorial_hypotheses':['Ask for a visual decision immediately.','Reveal the factual answer near seconds6–9, then use the remaining time to explain why.','Make geography visible through a map, missing flag detail or spatial comparison.','Use one clear trap per video; avoid unsupported claims like only1% know.','End with a question about the viewer’s choice, not a demand to spam comments.'],
'limits':'These examples demonstrate demand for formats, not guaranteed performance or causal proof. EN/RU 20–30-second originals are shorter than several benchmarks.',
'evaluation':'Compare formats at24h and72h using shown-in-feed, stayed-to-watch, average percentage viewed, engaged views and comments per1000 engaged views. Compare similar age/language; do not infer suppression from raw views alone.'}
(R/'research/analysis.json').write_text(json.dumps(research,ensure_ascii=False,indent=2))
(R/'dedup-and-calendar-audit.json').write_text(json.dumps({'new_scripts':66,'topics':33,'languages':dict(collections.Counter(m['lang'] for m in rows)),'dates':sorted({m['proposed_at'][:10] for m in rows}),'per_day_per_language':3,'historical_script_records_checked':len(existing),'exact_script_duplicates':matches,'native_queue_audits':['research/en-queue-2026-12-01.txt','research/ru-queue-2026-12-01.txt'],'native_dedup_required_again_before_upload':True,'existing_slots_preserved':True,'overlap_note':'Some countries appeared before; new scripts use different questions or explanations. This is not a guarantee of no semantic overlap in every historical short.'},ensure_ascii=False,indent=2))
pubs=[{'id':m['id'],'lang':m['lang'],'channel_id':m['channel_id'],'version_id':m['version_id'],'proposed_at':m['proposed_at'],'planned_at':None,'url':None,'native_status':None,'status':'awaiting_cedar_and_export','verified_at':None} for m in rows]
(R/'youtube-publications.json').write_text(json.dumps({'batch':'dec05-15-en-ru-v1','records':pubs,'confirmed':0,'native_queue_audit_required':True},ensure_ascii=False,indent=2))
esc=html.escape
cards=[]
for m in rows:
 cards.append('<article data-lang="'+m['lang']+'"><div class="tag">'+m['proposed_at'][:10]+' · '+m['proposed_at'][11:16]+' Madrid · '+m['lang'].upper()+'</div><h2>'+esc(m['title'])+'</h2><p class="answer">'+esc(m['answer'])+'</p>'+''.join('<p><b>'+label+'</b> '+esc(seg)+'</p>' for label,seg in zip(['Хук','Вопрос','Ответ','Объяснение','Финал'],m['segments']))+'<details><summary>Источники и идентификатор</summary><p>'+esc(m['id'])+'</p>'+''.join('<p><a href="'+esc(u)+'">'+esc(u)+'</a></p>' for u in m['sources'])+'</details></article>')
examples=''.join('<li><a href="'+x['url']+'">'+esc(x['title'])+'</a> — '+str(x.get('views',x.get('views_display')))+'; '+esc(x['verification'])+'</li>' for x in research['examples'])
doc='''<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>World Arena · EN/RU 5–15 декабря</title><style>body{margin:0;background:#f4f1e8;color:#102e35;font:17px/1.5 system-ui}main{max-width:1050px;margin:auto;padding:35px 20px}h1{font-size:clamp(28px,5vw,48px);line-height:1.1}h2{font-size:25px;margin:12px 0}.notice{padding:20px;border-left:5px solid #3067e9;background:white}.controls{position:sticky;top:0;padding:14px 0;background:#f4f1e8;z-index:2}button{padding:12px 20px;border:0;border-radius:20px;background:#102e35;color:white;margin-right:8px;cursor:pointer}article{padding:25px;background:white;border-radius:18px;margin:18px 0}.tag{color:#3067e9;font-weight:700}.answer{font-weight:800}a{color:#3067e9}details{font-size:14px;overflow-wrap:anywhere}li{margin:12px 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:18px}article p{margin:12px 0}</style><main><h1>66 сценариев на 5–15 декабря</h1><p>33 темы × EN/RU · три Shorts ежедневно на каждом канале · Cedar · тихая оригинальная музыка.</p><div class="notice"><b>Подготовка, не опубликованная очередь.</b> 66 сценариев и визуальные заготовки готовы. Новых озвучек и MP4: 0. Ключ OpenAI истёк; для Cedar требуется обновление. Времена предварительные, перед загрузкой — повторная проверка Studio. Прежняя партия:81/84;3UK отдельно ожидают снятия лимита.</div><h2>Что взяли из миллионников</h2><p>Визуальный выбор с первого кадра, неожиданный ответ, объяснение на карте. Это рабочие гипотезы для тестирования, а не обещание миллионов. Первые два примера проверены по полным данным видео; остальные — округлённые счётчики поиска. Исторические примеры включены по вашему разрешению.</p><ul>'''+examples+'''</ul><div class="controls"><button onclick="filter('all')">Все66</button><button onclick="filter('en')">EN33</button><button onclick="filter('ru')">RU33</button></div><div class="grid">'''+''.join(cards)+'''</div></main><script>function filter(l){document.querySelectorAll('article').forEach(x=>x.hidden=l!=='all'&&x.dataset.lang!==l)}</script></html>'''
(R/'review.html').write_text(doc)
(R/'PUBLICATION-RESULT.txt').write_text('Подготовка1Dec2026:66сценариев(EN33/RU33),33темы,5–15Dec11/15/19Madrid.\n0новыхозвучек,0MP4,0публикаций. HTTP401expired_secret_key. Не публиковать visual-drafts.\nВизуальныешаблоны и календарь подготовлены; точнаясинхронизация/проверказвука послеCedar.\nWeekly84:81/84;3UKожидают2Dec23:11Madrid иповторнойпроверки.\n')
print('PREPARATION AUDIT:66 unique scripts,22 channel-days,3/day,exact duplicates0; audio blocked')
