import json,shutil,hashlib
from pathlib import Path
from produce_batch import R,FF,run,probe,save
archive=R/'audio/original-takes';archive.mkdir(exist_ok=True)
aarchive=R/'alignment/original-takes';aarchive.mkdir(exist_ok=True)
revisions={}
for suffix in ['BorderRU','BorderES','BledES','NameEN','LatitudeEN','LatitudeUK','JamaicaUK']:
 ident='DiscoveryCedar'+suffix;wav=R/'audio'/(ident+'.wav');evidence=wav.with_suffix('.json')
 if (archive/wav.name).exists():raise SystemExit('Already installed; inspect rather than repeat: '+ident)
 shutil.copy2(wav,archive/wav.name);shutil.copy2(evidence,archive/evidence.name)
 if suffix=='JamaicaUK':
  new=R/'audio'/(ident+'-retake1.wav');info=json.loads(new.with_suffix('.json').read_text());shutil.copy2(new,wav)
  revisions['DiscoveryVoiceJamaicaUK']={'segments':info['segments'],'voiceover':' '.join(info['segments'])}
 else:
  cta=R/'audio'/(ident+'-cta.wav');info=json.loads(cta.with_suffix('.json').read_text());duration=float(probe(wav)['format']['duration'])
  run([FF,'-v','error','-y','-i',str(archive/wav.name),'-i',str(cta),'-filter_complex',f'[0:a]atrim=end={duration-.10},asetpts=PTS-STARTPTS[a];[a][1:a]concat=n=2:v=0:a=1[out]','-map','[out]',str(wav)])
  if suffix=='LatitudeUK':
   m=next(x for x in json.loads((R.parent/'metadata.json').read_text()) if x['id']=='DiscoveryVoiceLatitudeUK');segments=m['segments'][:];segments[-1]='Теж обрав Нью-Йорк? Покажи другові.';revisions[m['id']]={'segments':segments,'voiceover':' '.join(segments)}
 seconds=float(probe(wav)['format']['duration']);assert seconds+.3<=30,(ident,seconds)
 save(evidence,{'id':ident,'seconds':seconds,'repair':'shorter_full_take' if suffix=='JamaicaUK' else 'restored_complete_Cedar_closing_line','preserved_original':str(archive/wav.name),'additional_request':info,'sha256':hashlib.sha256(wav.read_bytes()).hexdigest()})
 align=R/'alignment'/(ident+'.json')
 if align.exists():shutil.move(align,aarchive/align.name)
 print(ident,seconds,flush=True)
save(R/'script-revisions.json',revisions)
