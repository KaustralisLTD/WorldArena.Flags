import subprocess,time,json,sys,hashlib,os
from pathlib import Path
root=Path(__file__).resolve().parents[2]
format=sys.argv[1];langs=sys.argv[2:] or list(json.loads((root/'Marketing/flags-store-dec03/headlines.json').read_text()))
device={'iphone':'47F186EF-D00A-465F-A462-9A85C102FE16','ipad':'0F1C060A-A390-4B04-8522-FB03901AF8E0'}[format]
device=os.environ.get('CAPTURE_DEVICE',device)
bundle=os.environ.get('CAPTURE_BUNDLE','Kaustralis.WorldArena.Flags')
def run(*args):return subprocess.check_output(args,stderr=subprocess.STDOUT,text=True,timeout=60).strip()
container=Path(run('xcrun','simctl','get_app_container',device,bundle,'data'))/'Documents';container.mkdir(exist_ok=True)
ready=container/'store-capture-ready.txt';ack=container/'store-capture-ack.txt'
scenes=['quiz','duel','map','achievements','quests','league','statistics','country','regions','avatars']
for lang in langs:
 out=root/'artifacts/flags-store-dec03/raw'/format/lang;out.mkdir(parents=True,exist_ok=True)
 if all((out/(s+'.png')).exists() and (out/(s+'.png')).stat().st_size>10000 for s in scenes):print(format,lang,'already captured',flush=True);continue
 ready.unlink(missing_ok=True);ack.unlink(missing_ok=True)
 run('xcrun','simctl','launch','--terminate-running-process',device,bundle,'UITesting','StoreCaptureGallery','StoreCaptureBatch','StoreMediaCapture','UITestingNormalText','-StoreCapturePage','0','-selectedLanguage',lang,'-selectedTheme','dark','-AppleLanguages','('+lang+')','-AppleLocale',lang.replace('-','_'))
 for index,scene in enumerate(scenes):
  target=lang+':'+str(index);deadline=time.time()+90
  while not ready.exists() or ready.read_text()!=target:
   if time.time()>deadline:raise RuntimeError('Capture marker timeout '+target+' actual '+(ready.read_text() if ready.exists() else 'missing'))
   time.sleep(.2)
  if format=='ipad' and scene in ['map','country']:time.sleep(5)
  path=out/(scene+'.png');run('xcrun','simctl','io',device,'screenshot',str(path));assert path.stat().st_size>10000
  ack.write_text(target)
 print(format,lang,'10 current UI screens captured',flush=True)
