from pathlib import Path
import json,shutil
R=Path(__file__).resolve().parent
replace={
'WeeklyClockUK':('Але сонце цьому правилу не підкоряється. На заході сонячний полудень настає пізніше, ніж на сході. Офіційні годинники водночас показують однаковий час: держава обрала єдиний стандарт.','Сонце цьому правилу не підкоряється. На заході сонячний полудень настає пізніше, ніж на сході. Але офіційні годинники показують однаковий час.'),
'WeeklyMapleRU':('Символом является сам кленовый лист, а его форма — стилизованный рисунок. Любому числу хочется придумать красивую историю. Но убедительное объяснение не обязательно правильное. Именно так рождаются географические мифы.','Символом является сам кленовый лист, а его форма — стилизованный рисунок. Убедительная история о числе не обязательно правильна. Так рождаются географические мифы.'),
'WeeklyKotteRU':('Полное название города — Шри-Джаяварденепура-Котте. Коломбо остаётся торговым центром и сохраняет государственные функции. Поэтому слово «законодательная» меняет ответ. В разных городах могут находиться разные органы власти.','Полное название — Шри-Джаяварденепура-Котте. Коломбо остаётся торговым центром и сохраняет государственные функции. Поэтому слово «законодательная» меняет ответ.'),
'WeeklyKotteUK':('Повна назва міста — Шрі-Джаяварденепура-Котте. Коломбо залишається торговельним центром і зберігає державні функції. Тому слово «законодавча» змінює відповідь. У різних містах можуть працювати різні органи влади.','Повна назва — Шрі-Джаяварденепура-Котте. Коломбо залишається торговельним центром і зберігає державні функції. Тому слово «законодавча» змінює відповідь.'),
'WeeklyElementsUK':('Автор прапора пов’язував кольори із синявою гір, льодом і вогнем. Знайома палітра набула місцевого сенсу на острові льодовиків і вулканів. Малюнок допомагає прочитати історію.','Автор прапора пов’язував кольори із синявою гір, льодом і вогнем. Це місцевий зміст знайомих кольорів на острові льодовиків і вулканів.')}
rows=json.loads((R/'scripts.json').read_text());archive=R/'archive/take2';archive.mkdir(exist_ok=True);shutil.copy2(R/'scripts.json',archive/'scripts.json');changed=[]
for m in rows:
 if m['id'] not in replace:continue
 old,new=replace[m['id']]
 if old not in m['voiceover']:continue
 for key in ['voiceover','description','instagram_caption']:m[key]=m[key].replace(old,new)
 m['segments']=[s.replace(old,new) for s in m['segments']];m['script_revision']=3;changed.append(m['id'])
 for directory,suffixes in [('audio',['.wav','.json','.pending.json']),('alignment',['.json']),('mp4',['.mp4']),('qa',['-export.json'])]:
  for suffix in suffixes:
   f=R/directory/(m['id']+suffix)
   if f.exists():
    d=archive/directory;d.mkdir(exist_ok=True);f.rename(d/f.name)
(R/'scripts.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
p=R/'metadata.json';meta=json.loads(p.read_text());p.write_text(json.dumps([m for m in meta if m['id'] not in changed],ensure_ascii=False,indent=2))
print('Shortened',changed)
