from pathlib import Path
import json,hashlib,subprocess,shutil
R=Path(__file__).resolve().parent
rows=json.loads((R/'scripts.json').read_text())
missing='DateLineEN DateLineES FederalES NullEN NullUK ParrotEN WashingtonES RaysES ClockES MapleUK AbujaES IdealsEN IdealsRU IdealsES KotteEN RiverUK ElementsEN ElementsES WellingtonEN WellingtonRU LongitudeEN LongitudeRU LongitudeES TrigramsUK ReykjavikRU ReykjavikUK ReykjavikES ElementsUK'.split()
# The final API request lost its process without returning a file. Do not repeat it.
# Recover the complete factual narration from the preserved Cedar take, removing the optional final filler sentence.
ident='WeeklyElementsUK';archive=R/'archive/take2';src=archive/'audio'/(ident+'.wav');dst=R/'audio'/(ident+'.wav')
if not dst.exists():
 subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-i',str(src),'-t','25.85','-af','afade=t=out:st=25.80:d=0.05','-c:a','pcm_s16le',str(dst)],check=True)
 old=json.loads((archive/'scripts.json').read_text());original=next(x for x in old if x['id']==ident)
 for m in rows:
  if m['id']==ident:
   for k in ['segments','voiceover','description','instagram_caption']:m[k]=original[k]
   filler=' Малюнок допомагає прочитати історію.'
   m['segments'][3]=m['segments'][3].replace(filler,'');m['voiceover']=' '.join(m['segments']);m['script_revision']=4
   m['description']=m['description'].replace(filler,'');m['instagram_caption']=m['instagram_caption'].replace(filler,'')
 report=json.loads((archive/'audio'/(ident+'.json')).read_text());report.update({'seconds':25.85,'sha256':hashlib.sha256(dst.read_bytes()).hexdigest(),'edit':'Keep complete explanation to25.85s, remove optional filler/CTA; visual CTA used. No speed change.','source_audio':str(src),'superseded_request_status':'unknown_result_process_ended_no_file_do_not_retry'})
 (R/'audio'/(ident+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2))
for m in rows:
 m['cta_visual_only']=m['id'][6:] in missing
 m['narration_script']=' '.join(m['segments'][:4] if m['cta_visual_only'] else m['segments'])
 m['cta_text']=m['segments'][4]
 m['asset_attribution']={'flags':'Flag SVGs: Flagpedia/flagcdn, based on Wikimedia Commons. https://flagpedia.net/download/api','maps':'Natural Earth map data, public domain. https://www.naturalearthdata.com/about/terms-of-use/'}
 credit={'en':'Flag artwork: Flagpedia / Wikimedia Commons. Maps: Natural Earth (public domain).','ru':'Флаги: Flagpedia / Wikimedia Commons. Карты: Natural Earth (общественное достояние).','uk':'Прапори: Flagpedia / Wikimedia Commons. Карти: Natural Earth (суспільне надбання).','es':'Banderas: Flagpedia / Wikimedia Commons. Mapas: Natural Earth (dominio público).'}[m['lang']]
 for k in ['description','instagram_caption']:
  if credit not in m[k]:m[k]+='\n'+credit
(R/'scripts.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
# Preparation is complete; invalidate its intermediate metadata, preserve for audit.
meta=R/'metadata.json'
if meta.exists():shutil.copy2(meta,R/'archive/metadata-before-final-captions.json');meta.write_text('[]')
print('84 narration records; visual-only closing cards:',sum(m['cta_visual_only'] for m in rows))
