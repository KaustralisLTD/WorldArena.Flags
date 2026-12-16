"""Remove explicitly selected redundant sentences at verified pauses; preserve original takes."""
import json,re,difflib,hashlib,shutil,subprocess,os
from pathlib import Path
R=Path(__file__).resolve().parent
cuts={
'DecemberIndiaSeasRU':'Названия встанут на места.',
'DecemberHagueRU':'Поэтому оба города важны, но отвечают на разные вопросы.',
'DecemberThreeCapitalsRU':'Размер города не определяет его столичный статус.',
'DecemberSwissSquareRU':'Подгонять его под пропорции всех остальных — значит менять правильный рисунок.',
'DecemberSpainAfricaRU':'Близкий остров — уже другая подсказка: его отделяет вода.',
'DecemberBudaPestRU':'Названия сохранились в слове «Будапешт» после объединения городов вместе с Обудой.',
'DecemberEuropeStarsRU':'Поэтому по количеству звёзд невозможно определить, сколько государств в него входит.',
'DecemberNepalShapeRU':'Поэтому солнце и луна для первого ответа даже не понадобятся.',
'DecemberSinaiRU':'Государственные границы и границы континентов не обязаны совпадать.',
}
norm=lambda s:re.sub(r'[^\w]','',s.lower().replace('ё','е'))
rows=json.loads((R/'scripts.json').read_text())
for m in rows:
 ident=m['id'];phrase=cuts.get(ident)
 if not phrase or phrase not in m['segments'][3]:continue
 p=R/'alignment'/(ident+'.json');a=json.loads(p.read_text());words=a['recognized_words'];tokens=[norm(x) for x in phrase.split() if norm(x)]
 best=(0,0,0)
 for i in range(len(words)):
  for length in range(max(1,len(tokens)-3),len(tokens)+4):
   selected=words[i:i+length];ratio=difflib.SequenceMatcher(None,tokens,[norm(w['text']) for w in selected],autojunk=False).ratio()
   if ratio>best[0]:best=(ratio,i,i+len(selected))
 ratio,i,j=best
 if ratio<.8:raise ValueError((ident,'Uncertain cut',best))
 start=max(0,words[i]['start']-.10);end=min(a['seconds'],words[j-1]['end']+.10);delta=end-start
 if a['seconds']-delta<18:raise ValueError((ident,'Cut too short'))
 archive=R/'archive/natural-take-1';archive.mkdir(parents=True,exist_ok=True)
 for ext in ['wav','json']:shutil.copy2(R/'audio'/(ident+'.'+ext),archive/(ident+'.'+ext))
 shutil.copy2(p,archive/(ident+'-alignment.json'));(archive/(ident+'-script.json')).write_text(json.dumps(m,ensure_ascii=False,indent=2))
 tmp=R/'audio'/(ident+'.edit.wav')
 filt=f'[0:a]atrim=0:{start},asetpts=PTS-STARTPTS,afade=t=out:st={max(0,start-.015)}:d=0.015[x];[0:a]atrim=start={end},asetpts=PTS-STARTPTS,afade=t=in:d=0.015[y];[x][y]concat=n=2:v=0:a=1[out]'
 subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-i',str(archive/(ident+'.wav')),'-filter_complex',filt,'-map','[out]','-c:a','pcm_s16le',str(tmp)],check=True);os.replace(tmp,R/'audio'/(ident+'.wav'))
 seconds=float(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','error','-show_entries','format=duration','-of','default=nw=1:nk=1',str(R/'audio'/(ident+'.wav'))]))
 m['segments'][3]=m['segments'][3].replace(phrase,'').strip();m['segments'][3]=re.sub(' +',' ',m['segments'][3]);m['voiceover']=' '.join(m['segments']);m['description']=m['description'].replace(phrase,'');m['script_revision']=2;m['script_sha256']=hashlib.sha256(m['voiceover'].encode()).hexdigest()
 keep=[]
 for k,w in enumerate(words):
  if k<i:keep.append(w)
  elif k>=j:keep.append({**w,'start':max(start,w['start']-delta),'end':max(start,w['end']-delta)})
 a.update(recognized_words=keep,seconds=seconds,source_text=m['voiceover'],transcript=' '.join(w['text'] for w in keep),edit={'removed_sentence':phrase,'cut_start':start,'cut_end':end,'match':ratio,'tempo':1})
 p.write_text(json.dumps(a,ensure_ascii=False,indent=2));report=json.loads((archive/(ident+'.json')).read_text());report.update(seconds=seconds,sha256=hashlib.sha256((R/'audio'/(ident+'.wav')).read_bytes()).hexdigest(),source_audio=str(archive/(ident+'.wav')),edit=a['edit'],narration_script=m['voiceover']);(R/'audio'/(ident+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(ident,seconds,'cut',round(start,2),round(end,2),flush=True)
(R/'scripts.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
