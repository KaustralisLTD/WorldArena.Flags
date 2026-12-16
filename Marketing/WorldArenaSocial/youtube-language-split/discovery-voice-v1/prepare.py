import json
from pathlib import Path
R=Path(__file__).resolve().parent
CHANNELS={'en':'UCEt4IZD7SyY04-Qpxg--Xcg','ru':'UCxF8bavzO8N3ueyCaXQ3zVQ','uk':'UCzLjsyZqRatw-GMm-FLh6VQ','es':'UC73vz9oSUwvYRJhVLmru7IA'}
# Five beats: immediate challenge, choice, early reveal, explanation, soft invitation.
DATA={
'Border':{
'en': ['France borders Brazil?!','An ocean apart. So where could they possibly meet?','In French Guiana, in South America. It is part of France.','That makes Brazil a land neighbour of France. In fact, this is France’s longest land border. A map of Europe alone hides the answer.','Who would challenge that answer? Send them this map.'],
'ru': ['Франция — сосед Бразилии?!','Между ними океан. Где же проходит общая граница?','Во Французской Гвиане, в Южной Америке. Это часть Франции.','Поэтому Бразилия — её сухопутный сосед. Более того: это самая длинная сухопутная граница Франции. Карта одной Европы скрывает разгадку.','Кто бы с этим поспорил? Покажи ему эту карту.'],
'uk': ['Франція — сусід Бразилії?!','Між ними океан. Де ж проходить спільний кордон?','У Французькій Гвіані, в Південній Америці. Це частина Франції.','Тому Бразилія — її сухопутний сусід. Ба більше: це найдовший сухопутний кордон Франції. Карта самої Європи приховує розгадку.','Хто б із цим посперечався? Покажи йому цю карту.'],
'es': ['¡¿Francia limita con Brasil?!','Hay un océano entre ambos. ¿Dónde podrían tocarse?','En la Guayana Francesa, en Sudamérica. Forma parte de Francia.','Por eso Brasil es vecino terrestre de Francia. De hecho, es su frontera terrestre más larga. Un mapa de Europa esconde la respuesta.','¿Quién discutiría esta respuesta? Enséñale este mapa.']},
'Bled':{
'en':['Switzerland? Look again.','This island church is your clue. Switzerland, Slovenia, or Austria?','Slovenia. This is Lake Bled.','The church stands on the island in the middle of the lake. Mountains alone could mislead you. The island and church together are the useful clue.','What gave it away? Try another country through our channel links.'],
'ru':['Швейцария? Присмотрись.','Церковь на острове — твоя подсказка. Швейцария, Словения или Австрия?','Словения. Это озеро Блед.','Церковь стоит на острове посреди озера. Одни горы могли бы сбить с толку. Здесь важна именно пара: маленький остров и церковь на нём.','Какая деталь подсказала ответ? Ещё страны — по ссылкам на канале.'],
'uk':['Швейцарія? Придивись.','Церква на острові — твоя підказка. Швейцарія, Словенія чи Австрія?','Словенія. Це озеро Блед.','Церква стоїть на острові посеред озера. Самі гори могли б збити з пантелику. Тут важливе поєднання: маленький острів і церква на ньому.','Яка деталь підказала відповідь? Ще країни — за посиланнями на каналі.'],
'es':['¿Suiza? Mira otra vez.','La iglesia en la isla es la pista. ¿Suiza, Eslovenia o Austria?','Eslovenia. Es el lago Bled.','La iglesia está en una isla en medio del lago. Las montañas solas podrían engañarte. La pista útil es la combinación de la isla y su iglesia.','¿Qué detalle te ayudó? Prueba otro país desde nuestro canal.']},
'Name':{
'en':['You know this country.','But can you recognise its own name? Hungary, Finland, or Poland?','Hungary. This is what the country is called in Hungarian.','A country’s local name can look completely different in another language. Budapest is its capital. The unfamiliar word was the trap, not an unfamiliar country.','Did you recognise it? Leave your country’s local name below.'],
'ru':['Ты знаешь эту страну.','Но узнаешь её собственное название? Венгрия, Финляндия или Польша?','Это Венгрия. Так страна называется на венгерском языке.','Местное название страны может совсем не походить на привычное нам. Её столица — Будапешт. Ловушкой было незнакомое слово, а не незнакомая страна.','Узнал название? Напиши, как называют твою страну дома.'],
'uk':['Ти знаєш цю країну.','А впізнаєш її власну назву? Угорщина, Фінляндія чи Польща?','Це Угорщина. Так країна називається угорською мовою.','Місцева назва країни може зовсім не нагадувати звичну для нас. Її столиця — Будапешт. Пасткою було незнайоме слово, а не незнайома країна.','Упізнав назву? Напиши, як називають твою країну вдома.'],
'es':['Conoces este país.','¿Pero reconoces su nombre local? ¿Hungría, Finlandia o Polonia?','Es Hungría. Así se llama el país en húngaro.','El nombre local puede ser muy diferente del que usamos en español. Su capital es Budapest. La trampa era la palabra desconocida, no un país desconocido.','¿Lo reconociste? Escribe cómo se llama tu país en su idioma.']},
'Jamaica':{
'en':['No red. White. Or blue.','Can you name this national flag from the three remaining colours?','Jamaica. Green, black, and gold.','Look at the pattern: a gold diagonal cross, green triangles above and below, and black triangles on the sides. The colour combination was the clue.','Which colour helped you first? More flag quizzes on our channel.'],
'ru':['Ни красного. Ни белого.','И синего тоже нет. Узнаешь флаг по трём оставшимся цветам?','Ямайка. Зелёный, чёрный и золотой.','Посмотри на рисунок: золотой диагональный крест, зелёные треугольники сверху и снизу, чёрные — по бокам. Сочетание цветов уже выдавало ответ.','Какой цвет помог первым? Больше квизов про флаги — на канале.'],
'uk':['Ні червоного. Ні білого.','І синього теж немає. Упізнаєш прапор за трьома іншими кольорами?','Ямайка. Зелений, чорний і золотий.','Поглянь на малюнок: золотий діагональний хрест, зелені трикутники вгорі й унизу, чорні — з боків. Поєднання кольорів уже підказувало відповідь.','Який колір допоміг першим? Більше квізів про прапори — на каналі.'],
'es':['Ni rojo. Ni blanco.','Tampoco azul. ¿Reconoces esta bandera por los otros tres colores?','Jamaica. Verde, negro y dorado.','Fíjate en el dibujo: una cruz diagonal dorada, triángulos verdes arriba y abajo, y negros a los lados. La combinación de colores ya daba la pista.','¿Qué color te ayudó primero? Más retos de banderas en el canal.']},
'Latitude':{
'en':['Rome is further north?!','Than New York? Choose before the lines appear.','Yes. Rome is at about forty-two degrees north; New York, forty-one.','Using more precise numbers: forty-one point nine and forty point seven. The larger northern latitude wins. A city’s climate is not a reliable shortcut to its position.','Did you pick New York? Share this with your geography rival.'],
'ru':['Рим севернее?!','Чем Нью-Йорк? Выбери, пока не появились линии.','Да. Рим — примерно сорок два градуса северной широты, Нью-Йорк — сорок один.','Точнее: сорок одна целая девять десятых и сорок целых семь десятых. Больше северная широта — севернее город. Климат здесь легко сбивает с толку.','Тоже выбрал Нью-Йорк? Покажи это своему сопернику по географии.'],
'uk':['Рим північніше?!','За Нью-Йорк? Обери, поки не з’явилися лінії.','Так. Рим — приблизно сорок два градуси північної широти, Нью-Йорк — сорок один.','Точніше: сорок одна ціла дев’ять десятих і сорок цілих сім десятих. Більша північна широта — північніше місто. Клімат тут легко збиває з пантелику.','Теж обрав Нью-Йорк? Покажи це своєму супернику з географії.'],
'es':['¡¿Roma está más al norte?!','¿Que Nueva York? Elige antes de que aparezcan las líneas.','Sí. Roma está cerca de los cuarenta y dos grados norte; Nueva York, cuarenta y uno.','Más exactamente: cuarenta y uno coma nueve y cuarenta coma siete. La latitud norte mayor gana. El clima de una ciudad puede despistarte.','¿Elegiste Nueva York? Compártelo con tu rival en geografía.']}}
TITLES={
'Border':{'en':'France borders Brazil. How?','ru':'Франция граничит с Бразилией. Как?','uk':'Франція межує з Бразилією. Як?','es':'Francia limita con Brasil. ¿Cómo?'},
'Bled':{'en':'Switzerland? Look at the island.','ru':'Швейцария? Посмотри на остров.','uk':'Швейцарія? Поглянь на острів.','es':'¿Suiza? Mira la isla.'},
'Name':{'en':'Magyarország: which country is this?','ru':'Magyarország: что это за страна?','uk':'Magyarország: що це за країна?','es':'Magyarország: ¿qué país es?'},
'Jamaica':{'en':'A flag with no red, white or blue?','ru':'Флаг без красного, белого и синего?','uk':'Прапор без червоного, білого й синього?','es':'¿Una bandera sin rojo, blanco ni azul?'},
'Latitude':{'en':'Rome or New York: which is further north?','ru':'Рим или Нью-Йорк: кто севернее?','uk':'Рим чи Нью-Йорк: хто північніше?','es':'¿Roma o Nueva York: cuál está más al norte?'}}
SOURCES={
'Border':['https://www.diplomatie.gouv.fr/en/information-by-country/brazil/france-and-brazil','https://www.gov.br/planalto/en/latest-news/2023/05/presidents-lula-and-macron-meet-at-the-g7-summit-and-seal-resumption-of-brazil-france-relations'],
'Bled':['https://www.bled.si/en/what-to-see-do/attractions/2/lake-bled/'],
'Name':['https://www.mzv.sk/en/madarsko'],
'Jamaica':['https://jis.gov.jm/information/symbols/jamaica-national-flag/'],
'Latitude':['https://seekglobe.com/rome-is-further-north-than-new-york/']}
rows=[]
for topic,langs in DATA.items():
 for lang,segments in langs.items():
  ident='DiscoveryVoice'+topic+lang.upper()
  game='capital' if topic=='Latitude' else 'flags'
  rows.append(dict(id=ident,version_id='discovery-voice-v1/'+ident,topic=topic,lang=lang,channel_id=CHANNELS[lang],title=TITLES[topic][lang]+' | World Arena #Shorts',segments=segments,voiceover=' '.join(segments),description='https://'+game+'.worldarena.games\n\n'+' '.join(segments[2:])+'\n\n#WorldArena #GeographyQuiz #Shorts',game_url='https://'+game+'.worldarena.games',sources=SOURCES[topic],file=str(R/'mp4'/(ident+'.mp4')),status='script_ready',publication_status='not_uploaded',planned_at=None,music='Original World Arena discovery beat v6',new_content='New researched question, spoken explanation and scene-based reveal; not a cosmetic archive copy.',duration_target_seconds=[20,30]))
(R/'metadata.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
(R/'youtube-publications.json').write_text(json.dumps({'batch':'discovery-voice-v1','authorized_count':20,'priority':'After previously approved 52 unfinished nov20-25-v1 records; preserve confirmed slots; maximum 4/day/channel.','items':[{k:r[k] for k in ['id','version_id','lang','channel_id','title','file','publication_status','planned_at']} for r in rows]},ensure_ascii=False,indent=2))
md=['# Discovery voice v1 — 20 сценариев','Новая согласованная партия: 5 тем × EN/RU/UK/ES. Озвучка и музыка. Цель: 20–30 секунд. Публикация только после проверки очереди, черновиков и лимита целевого канала.','']
for r in rows:
 md+=['## '+r['id'],r['title'],'']+[f'{i+1}. {s}' for i,s in enumerate(r['segments'])]+['','Источник: '+', '.join(r['sources']),'']
(R/'SCRIPTS.md').write_text('\n'.join(md))
print('Prepared',len(rows),'localized scripts')
