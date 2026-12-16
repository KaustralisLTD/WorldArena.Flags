from pathlib import Path
import json,html,csv
R=Path(__file__).resolve().parent
rows=json.loads((R/'metadata.json').read_text())
style='''*{box-sizing:border-box}body{margin:0;background:#f4f1e8;color:#102e35;font:17px/1.5 system-ui,sans-serif}header,main{max-width:1180px;margin:auto;padding:36px 24px}header h1{font-size:clamp(32px,5vw,58px);line-height:1.08;letter-spacing:-2px;margin:16px 0}small{letter-spacing:3px;font-weight:800}nav{display:flex;gap:10px;flex-wrap:wrap;position:sticky;top:0;padding:16px 24px;background:#f4f1e8f5;z-index:2;border-bottom:1px solid #102e3520}button,a{color:inherit}button{font:inherit;border:1px solid #102e3530;border-radius:24px;padding:10px 20px;background:none;cursor:pointer}button[aria-pressed=true]{background:#102e35;color:#d8f76d}section{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px}article{min-width:0;background:#fffaf2;border-radius:18px;padding:14px;border:1px solid #102e3518}video{width:100%;max-height:590px;aspect-ratio:9/16;display:block;border-radius:12px;background:#102e35}h2{font-size:21px;line-height:1.25}article p{font-size:14px}details{font-size:14px;overflow-wrap:anywhere}a.download{display:inline-block;padding:8px 15px;background:#d8f76d;border-radius:18px;text-decoration:none}.note{color:#53696b;max-width:850px}.day{grid-column:1/-1;font-size:28px;margin:30px 0 0}.hidden{display:none!important}@media(max-width:700px){section{grid-template-columns:1fr}header,main{padding:24px 16px}video{max-height:none}nav{padding:12px 16px}}'''
parts=['<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>World Arena · 84 новых квиза</title><style>'+style+'</style><header><small>WORLD ARENA · НОВАЯ НЕДЕЛЯ</small><h1>21 идея.<br>Четыре языка.</h1><p>Cedar · тихая музыка · анимированный ответ и объяснение</p><p class="note">План: 28 ноября — 4 декабря, по3 видео в день на язык. Даты предварительные до проверки очередей. Эта страница показывает готовые файлы, а не подтверждает публикации.</p></header><nav>']
for lang,title in [('ru','Русский'),('uk','Українська'),('en','English'),('es','Español')]:parts.append(f'<button data-lang="{lang}" aria-pressed="{str(lang=="ru").lower()}">{title}</button>')
parts.append('</nav><main><section>')
for lang in ['ru','uk','en','es']:
 day=0
 for m in rows:
  if m['lang']!=lang:continue
  hidden=' hidden' if lang!='ru' else ''
  if m['day']!=day:
   day=m['day'];parts.append(f'<h2 class="day item{hidden}" data-lang="{lang}">День {day} · {html.escape(m["proposed_at"][:10])}</h2>')
  ident=m['id'];poster=f'qa/{ident}-20.png';title=html.escape(m['title'].replace(' | World Arena',''));spoken=html.escape(m.get('narration_script',m['voiceover']))
  parts.append(f'<article class="item{hidden}" data-lang="{lang}"><video controls playsinline preload="none" poster="{poster}" src="mp4/{ident}.mp4"></video><h2>{title}</h2><p>{m["duration_seconds"]:.1f} сек · {m["proposed_at"][11:16]} Madrid · {lang.upper()}</p><a class="download" href="mp4/{ident}.mp4" download>Скачать MP4</a><details><summary>Сценарий и источники</summary><p>{spoken}</p><p>В конце: {html.escape(m["cta_text"])}</p>')
  parts.extend(f'<p><a href="{html.escape(u)}">{html.escape(u)}</a></p>' for u in m['sources']);parts.append('</details></article>')
parts.append('''</section></main><script>document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{document.querySelectorAll('video').forEach(v=>v.pause());document.querySelectorAll('nav button').forEach(x=>x.setAttribute('aria-pressed',x===b?'true':'false'));document.querySelectorAll('.item').forEach(x=>x.classList.toggle('hidden',x.dataset.lang!==b.dataset.lang));});</script></html>''')
(R/'PREVIEW.html').write_text(''.join(parts))
with (R/'weekly-calendar.csv').open('w',newline='') as f:
 w=csv.writer(f);w.writerow(['version_id','language','proposed_at_Madrid','title','file','status']);w.writerows([[m['version_id'],m['lang'],m['proposed_at'],m['title'],m['file'],'proposed_not_yet_scheduled'] for m in rows])
print('Preview and calendar',len(rows))
