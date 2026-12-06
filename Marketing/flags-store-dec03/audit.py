import json,hashlib,struct,zlib
from pathlib import Path
root=Path(__file__).resolve().parents[2]/'artifacts/flags-store-dec03'
langs=list(json.loads((Path(__file__).parent/'headlines.json').read_text()))
scenes=['quiz','duel','map','country','regions','quests','achievements','league','statistics','avatars']
def check(p,size):
 b=p.read_bytes();assert b[:8]==b'\x89PNG\r\n\x1a\n',str(p)
 assert struct.unpack('>II',b[16:24])==size,(str(p),struct.unpack('>II',b[16:24]))
 pos=8;ended=False
 while pos<len(b):
  length=struct.unpack('>I',b[pos:pos+4])[0];chunk=b[pos+4:pos+8+length];crc=struct.unpack('>I',b[pos+8+length:pos+12+length])[0]
  assert zlib.crc32(chunk)==crc,'PNG CRC '+str(p)
  pos+=12+length
  if chunk[:4]==b'IEND':ended=True;break
 assert ended,str(p)
 return {'file':str(p.relative_to(root)),'width':size[0],'height':size[1],'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()}
report=[];missing=[]
for lang in langs:
 for fmt,size in [('iphone',(1320,2868)),('iphone-medium',(1206,2622)),('ipad',(2064,2752))]:
  for i in range(1,11):
   p=root/lang/fmt/f'{i:02}.png'
   if not p.exists() or p.stat().st_size<10000:missing.append(str(p.relative_to(root)));continue
   report.append(check(p,size))
(root/'file-audit.json').write_text(json.dumps({'expected':900,'verified':len(report),'missing':missing,'files':report},ensure_ascii=False,indent=2))
print(json.dumps({'expected':900,'verified':len(report),'missing':len(missing)}))
