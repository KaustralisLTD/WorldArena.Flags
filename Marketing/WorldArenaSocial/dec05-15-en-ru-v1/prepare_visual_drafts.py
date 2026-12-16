from pathlib import Path
import json
R=Path(__file__).resolve().parent
rows=json.loads((R/'scripts.json').read_text());out=[]
for m in rows:
 beats=[];bounds=[0,60,210,270,660,780]
 for i,s in enumerate(m['segments']):
  words=s.split();chunks=[' '.join(words[j:j+5]) for j in range(0,len(words),5)];width=(bounds[i+1]-bounds[i])/len(chunks)
  pages=[dict(text=c,from_frame=round(bounds[i]+j*width),to_frame=round(bounds[i]+(j+1)*width),startMs=round((bounds[i]+j*width)/30*1000),endMs=round((bounds[i]+(j+1)*width)/30*1000),timestampMs=None,confidence=None) for j,c in enumerate(chunks)]
  beats.append(dict(index=i,text=s,from_frame=bounds[i],duration_frames=bounds[i+1]-bounds[i],captions=pages))
 out.append({**m,'duration_frames':780,'duration_seconds':26,'beats':beats,'mixed_audio':None,'status':'silent_visual_draft_not_publishable','timing':'placeholder_pending_Cedar'})
(R/'visual-drafts.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
(R.parents[1]/'RegionMotion/src/december/data.json').write_text(json.dumps(out,ensure_ascii=False,indent=2))
