from collect_media import *
import subprocess
r=json.load(open(OUT/'anthem-attribution.json'))
for code,filename,title in [('GL','Nunarput.ogg','Nunarput utoqqarsuanngoravit'),('EH','Yabaniy es-sahara SADR anthem.ogg','Yā Banīy As-Saharā')]:
 i=fileinfo(filename);m=i['extmetadata'];url=i['url'];raw=OUT/(code+'.ogg');target=OUT/'anthems'/('anthem_'+code.lower()+'.m4a')
 with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60) as f:raw.write_bytes(f.read())
 subprocess.run(['/opt/homebrew/bin/ffmpeg','-v','error','-y','-i',str(raw),'-c:a','aac','-b:a','128k','-movflags','+faststart',str(target)],check=True)
 d=float(subprocess.check_output(['/opt/homebrew/bin/ffprobe','-v','quiet','-show_entries','format=duration','-of','csv=p=0',str(target)]));assert 2.5<d<600
 r[code]={'country':code,'anthem':title,'source':i['descriptionurl'],'license':m['LicenseShortName']['value'],'author':clean(m.get('Artist',{}).get('value')),'original':url,'duration':d,'sha256':hashlib.sha256(target.read_bytes()).hexdigest()};raw.unlink();print(code,d,flush=True)
(OUT/'anthem-attribution.json').write_text(json.dumps(r,ensure_ascii=False,indent=2))
