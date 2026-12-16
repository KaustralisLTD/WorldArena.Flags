from pathlib import Path
import json,wave,subprocess,math,os
from piper import PiperVoice,SynthesisConfig
R=Path(__file__).resolve().parent;P=R.parents[2]/'RegionMotion/public/discovery-voice'
rows=json.loads((R/'metadata.json').read_text())
UK={
'Border':["фра́нція — сусі́д брази́лії?!","між ни́ми океа́н. де ж прохо́дить спі́льний кордо́н?","у францу́зькій гвіа́ні, в півде́нній аме́риці. це части́на фра́нції.","то́му брази́лія — її́ сухопу́тний сусі́д. ба бі́льше: це найдо́вший сухопу́тний кордо́н фра́нції. ка́рта само́ї євро́пи прихо́вує розга́дку.","хто б із цим поспере́чався? покажи́ йому́ цю ка́рту."],
'Bled':["швейца́рія? придиви́сь.","це́рква на о́строві — твоя́ підка́зка. швейца́рія, слове́нія чи а́встрія?","слове́нія. це о́зеро блед.","це́рква стої́ть на о́строві посе́ред о́зера. самі́ го́ри могли́ б зби́ти з пантели́ку. тут важли́ве поєдна́ння: мале́нький о́стрів і це́рква на ньо́му.","яка́ дета́ль підказа́ла ві́дповідь? ще краї́ни — за посила́ннями на кана́лі."],
'Name':["ти зна́єш цю краї́ну.","а впізна́єш її́ вла́сну на́зву? уго́рщина, фінля́ндія чи по́льща?","це уго́рщина. так краї́на назива́ється уго́рською мо́вою.","місце́ва на́зва краї́ни мо́же зо́всім не нага́дувати зви́чну для нас. її́ столи́ця — будапе́шт. па́сткою було́ незнайо́ме сло́во, а не незнайо́ма краї́на.","упізна́в на́зву? напиши́, як назива́ють твою́ краї́ну вдо́ма."],
'Jamaica':["ні черво́ного. ні бі́лого.","і си́нього теж нема́є. упізна́єш пра́пор за трьома́ і́ншими кольора́ми?","яма́йка. зеле́ний, чо́рний і золоти́й.","погля́нь на малю́нок: золоти́й діагона́льний хрест, зеле́ні трику́тники вго́рі й унизу́, чо́рні — з бокі́в. поєдна́ння кольорі́в уже́ підка́зувало ві́дповідь.","яки́й ко́лір допомі́г пе́ршим? бі́льше кві́зів про прапори́ — на кана́лі."],
'Latitude':["рим півні́чніше?!","за нью йо́рк? обери́, по́ки не з'яви́лися лі́нії.","так. рим — прибли́зно со́рок два гра́дуси півні́чної широти́, нью йо́рк — со́рок оди́н.","точні́ше: со́рок одна́ ці́ла де́в'ять деся́тих і со́рок ці́лих сім деся́тих. бі́льша півні́чна широта́ — півні́чніше мі́сто. клі́мат тут ле́гко збива́є з пантели́ку.","теж обра́в нью йо́рк? покажи́ це своє́му супе́рнику з геогра́фії."]}
updates=json.loads((R/"voice-revision.json").read_text()) if os.environ.get("ONLY_VOICE_ID") else []
for lang in ['ru','uk']:
 voice=PiperVoice.load(R/'voices/models'/('ru-dmitri.onnx' if lang=='ru' else 'uk.onnx'))
 for m in [x for x in rows if x['lang']==lang]:
  if os.environ.get('ONLY_VOICE_ID') and m['id']!=os.environ['ONLY_VOICE_ID']:continue
  updates=[x for x in updates if x['id']!=m['id']]
  raw=[];spoken=UK[m['topic']] if lang=='uk' else m['segments']
  for i,text in enumerate(spoken):
   f=R/'voices'/f'{m["id"]}-{i}-r2.wav'
   with wave.open(str(f),'wb') as w:voice.synthesize_wav(text,w,SynthesisConfig(speaker_id=1 if lang=='uk' else 0,length_scale=1.04,noise_scale=.5,noise_w_scale=.333))
   with wave.open(str(f),'rb') as w:duration=w.getnframes()/w.getframerate()
   raw.append((f,duration))
  tempo=max(1,sum(d for _,d in raw)/27.0)
  if tempo>1.35:raise RuntimeError('Voice too fast '+m['id'])
  cursor=0;beats=[]
  for i,(f,d) in enumerate(raw):
   out=P/f'{m["id"]}-{i}-r2.wav'
   subprocess.run(['/opt/homebrew/bin/ffmpeg','-y','-v','error','-i',str(f),'-af',f'atempo={tempo:.5f},loudnorm=I=-17:TP=-2:LRA=7','-ar','48000',str(out)],check=True)
   with wave.open(str(out),'rb') as w:seconds=w.getnframes()/w.getframerate()
   frames=math.ceil(seconds*30)+4
   beats.append(dict(index=i,text=m['segments'][i],from_frame=cursor,duration_frames=frames,audio=out.name,seconds=seconds));cursor+=frames
  updates.append(dict(id=m['id'],beats=beats,duration_frames=max(630,cursor+12),voice_model='ru-dmitri' if lang=='ru' else 'uk-ukrainian_tts-mykyta',voice_revision=2,voice_tempo=tempo,tts_input=spoken))
  (R/'voice-revision.json').write_text(json.dumps(updates,ensure_ascii=False,indent=2))
  print('REVISED',m['id'],max(630,cursor+12)/30,flush=True)
