from collect_media import *
import subprocess
OUTA=OUT/'anthems';OUTA.mkdir(exist_ok=True)
report=json.load(open(OUT/'missing-anthems-sources.json'))
report['GL']=[{'id':'','name':'Nunarput utoqqarsuanngoravit','audio':['Nunarput.ogg']}]
report['EH']=[{'id':'','name':'Yā Banīy As-Saharā','audio':['Yabaniy es-sahara SADR anthem.ogg']}]
# National anthem used in territories; regional songs remain distinct from these recordings.
shared={'AI':'GB','AS':'US','BL':'FR','BM':'GB','BQ':'NL','CC':'AU','CX':'AU','FK':'GB','GF':'FR','GG':'GB','GI':'GB','GP':'FR','GU':'US','HK':'CN','IO':'GB','JE':'GB','KY':'GB','MF':'FR','MO':'CN','MQ':'FR','MS':'GB','NC':'FR','NF':'AU','PF':'FR','PM':'FR','PN':'GB','RE':'FR','SH':'GB','SJ':'NO','SX':'NL','TC':'GB','TK':'NZ','VG':'GB','WF':'FR','YT':'FR'}
# Fetch original recordings explicitly identified by the anthem's Wikidata P51.
manifest={};failures={}
for code,items in report.items():
 try:
  if code in shared:
   parent=shared[code]; url=f'https://flags.worldarena.games/anthems/anthem_{parent.lower()}.m4a?v=2'
   source={'country':code,'sharedNationalAnthemOf':parent,'source':f'https://en.wikipedia.org/wiki/{urllib.parse.quote(json.load(open(OUT/"country-identities.json"))[code]["name"])}','recordingSource':url,'note':'National anthem; regional anthem may be different.'}
  else:
   candidate=next((x for x in items if any(not f.endswith('.mid') for f in x['audio'])),None)
   if not candidate:raise ValueError('Needs curated real recording')
   filename=next(f for f in candidate['audio'] if not f.endswith('.mid')); info=fileinfo(filename)
   if not info:raise ValueError('Commons file missing')
   m=info.get('extmetadata',{});license=m.get('LicenseShortName',{}).get('value','')
   if not license:raise ValueError('No recording license')
   url=info['url'];source={'country':code,'anthem':candidate['name'],'wikidata':('https://www.wikidata.org/wiki/'+candidate['id']) if candidate['id'] else None,'source':info['descriptionurl'],'license':license,'licenseURL':m.get('LicenseUrl',{}).get('value'),'author':clean(m.get('Artist',{}).get('value')),'original':url}
  target=OUTA/f'anthem_{code.lower()}.m4a'
  if not target.exists():
   raw=OUTA/(code+'-source'+('.m4a' if code in shared else Path(urllib.parse.unquote(url)).suffix))
   with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60) as f:raw.write_bytes(f.read())
   subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-i',str(raw),'-vn','-c:a','aac','-b:a','128k','-movflags','+faststart',str(target)],check=True)
   raw.unlink()
  probe=json.loads(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','quiet','-show_format','-show_streams','-of','json',str(target)]));duration=float(probe['format']['duration'])
  if not 2.5<duration<600:raise ValueError('Invalid duration')
  source['duration']=round(duration,2);source['sha256']=hashlib.sha256(target.read_bytes()).hexdigest();manifest[code]=source
  print(code,'OK',duration,flush=True)
 except Exception as e:failures[code]=str(e);print(code,'FAIL',e,flush=True)
 (OUT/'anthem-attribution.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2));(OUT/'anthem-failures.json').write_text(json.dumps(failures,indent=2))
 time.sleep(1.5)
