"""Bounded Cedar revision of the 19 remaining authorized discovery videos."""
import argparse, difflib, hashlib, json, math, os, re, shutil, subprocess, urllib.error, urllib.request
from datetime import datetime, timezone
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel
from generate_samples import ENV, PROJECT, save

R=Path(__file__).resolve().parent
SOURCE=R.parent
MOTION=SOURCE.parents[2]/'RegionMotion'
PUBLIC=MOTION/'public'/'discovery-cedar'
FF='/opt/homebrew/bin/ffmpeg'
FP='/opt/homebrew/bin/ffprobe'
LANG={'en':'English','ru':'Russian','uk':'Ukrainian','es':'Spanish from Spain'}
STYLE='Be a warm, engaging geography presenter talking to one friend. Start with genuine curiosity, then reveal the answer confidently. Brisk but unhurried, aim for 24-29 seconds for this complete script. Expressive but restrained intonation and connected phrasing. No announcer booming, exaggerated theatre, sing-song cadence, or robotic word-by-word delivery. Preserve every word, no added introductions, instructions or sounds. Do not imitate any real person.'
def stamp():return datetime.now(timezone.utc).isoformat()
def probe(p):return json.loads(subprocess.check_output([FP,'-v','error','-show_streams','-show_format','-of','json',str(p)]))
def run(args):subprocess.run(args,check=True,capture_output=True)
def norm(s):return ''.join(re.findall(r'\w',s.lower().replace('ё','е')))
def paths(ident):return R/'audio'/(ident+'.wav'),R/'audio'/(ident+'.json')

def generate(rows):
    match=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',ENV.read_text(),re.M)
    if not match:raise SystemExit('Configured credential unavailable')
    key=match.group(1).strip().strip('\"\'')
    assert len(rows)==19
    for m in rows:
        ident=m['id'].replace('DiscoveryVoice','DiscoveryCedar');wav,evidence=paths(ident);pending=evidence.with_suffix('.pending.json')
        if wav.exists() and evidence.exists():continue
        if pending.exists():raise SystemExit('Unconfirmed prior request: '+ident)
        assert len(m['voiceover'])<1600
        request={'model':'gpt-4o-mini-tts','voice':'cedar','input':m['voiceover'].strip(),'response_format':'wav','instructions':f"Speak only the supplied text in natural native {LANG[m['lang']]}, with authentic pronunciation and word stress. "+STYLE}
        save(pending,{'status':'request_started','at':stamp(),'id':ident})
        req=urllib.request.Request('https://api.openai.com/v1/audio/speech',data=json.dumps(request).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key,'OpenAI-Project':PROJECT})
        try:
            with urllib.request.urlopen(req,timeout=150) as response:raw=response.read();rid=response.headers.get('x-request-id')
        except urllib.error.HTTPError as e:
            save(pending,{'status':'failed','http_status':e.code,'at':stamp()});raise SystemExit('API stopped: HTTP '+str(e.code)) from None
        except Exception:raise SystemExit('Request interrupted; inspect pending record before retrying: '+ident) from None
        wav.write_bytes(raw);seconds=float(probe(wav)['format']['duration'])
        save(evidence,{'id':ident,'source_id':m['id'],'request':request,'request_id':rid,'project_id':PROJECT,'seconds':seconds,'sha256':hashlib.sha256(raw).hexdigest(),'generated_at':stamp(),'cost_not_returned':True})
        save(pending,{'status':'completed','evidence':str(evidence)})
        print(json.dumps({'generated':ident,'seconds':seconds}),flush=True)

def align(m,model):
    ident=m['id'].replace('DiscoveryVoice','DiscoveryCedar');wav,evidence=paths(ident);out=R/'alignment'/(ident+'.json')
    if out.exists():return json.loads(out.read_text())
    segs,info=model.transcribe(str(wav),language=m['lang'],beam_size=5,word_timestamps=True,condition_on_previous_text=False,vad_filter=False)
    words=[{'text':w.word.strip(),'start':w.start,'end':w.end,'probability':w.probability} for s in segs for w in s.words if norm(w.word)]
    source=[w for w in m['voiceover'].split() if norm(w)]
    matcher=difflib.SequenceMatcher(None,[norm(w) for w in source],[norm(w['text']) for w in words],autojunk=False)
    starts=[None]*len(source)
    for tag,i,j,a,b in matcher.get_opcodes():
        if tag=='equal':
            for x,y in zip(range(i,j),range(a,b)):starts[x]=words[y]['start']
        elif i<j and a<b:
            low=words[a]['start'];high=words[b-1]['end']
            for x in range(i,j):starts[x]=low+(high-low)*(x-i)/(j-i)
    seconds=float(probe(wav)['format']['duration'])
    anchors=[(-1,0.0)]+[(i,t) for i,t in enumerate(starts) if t is not None]+[(len(starts),seconds)]
    for (i,t),(j,u) in zip(anchors,anchors[1:]):
        for x in range(i+1,j):starts[x]=t+(u-t)*(x-i)/(j-i)
    caption_words=[{'text':(' ' if i else '')+w,'startMs':starts[i]*1000,'endMs':(starts[i+1] if i+1<len(source) else min(seconds,words[-1]['end']+.15))*1000,'timestampMs':None,'confidence':None} for i,w in enumerate(source)]
    result={'id':ident,'source_text':m['voiceover'],'transcript':' '.join(w['text'] for w in words),'word_similarity':round(matcher.ratio(),3),'recognized_words':words,'captions':caption_words,'seconds':seconds,'method':'Independent local faster-whisper small, then source-script alignment; no claim of human listening.'}
    save(out,result);print(json.dumps({'aligned':ident,'similarity':result['word_similarity'],'transcript':result['transcript']},ensure_ascii=False),flush=True);return result

def prepare(m,a):
    ident=m['id'].replace('DiscoveryVoice','DiscoveryCedar');wav,_=paths(ident)
    # Preserve the chosen natural voice. Do not accelerate long takes to hide overruns.
    seconds=a['seconds'];duration=max(20,math.ceil((seconds+.3)*30)/30)
    if duration>30:raise ValueError(f'{ident}: natural take {seconds:.2f}s exceeds target; needs a shorter script/retake')
    leveled=R/'audio'/(ident+'-leveled.wav');music=R/'audio'/(ident+'-quiet-music.wav');mix=PUBLIC/(ident+'-mix.wav')
    run([FF,'-v','error','-nostdin','-y','-i',str(wav),'-af','loudnorm=I=-16:TP=-1.5:LRA=9,apad','-t',str(duration),'-ar','48000','-ac','2',str(leveled)])
    run([FF,'-v','error','-nostdin','-y','-stream_loop','-1','-i',str(MOTION/'public/viral-six/original-discovery-beat.wav'),'-af',f'loudnorm=I=-38:TP=-9:LRA=7,afade=t=in:d=0.4,afade=t=out:st={duration-1.2}:d=1.2','-t',str(duration),'-ar','48000','-ac','2',str(music)])
    run([FF,'-v','error','-nostdin','-y','-i',str(leveled),'-i',str(music),'-filter_complex','[0:a]asplit=2[v][sc];[1:a][sc]sidechaincompress=threshold=0.04:ratio=4:attack=15:release=250[m];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.8414:level=0[out]','-map','[out]','-ar','48000','-ac','2',str(mix)])
    cap=a['captions'];offset=0;beats=[]
    for i,segment in enumerate(m['segments']):
        count=len([w for w in segment.split() if norm(w)]);selected=cap[offset:offset+count];offset+=count
        start=0 if i==0 else round(selected[0]['startMs']/1000*30)
        end=round(cap[offset]['startMs']/1000*30) if offset<len(cap) else round(duration*30)
        pages=[]
        for j in range(0,len(selected),6):
            chunk=selected[j:j+6];ps=start if j==0 else round(chunk[0]['startMs']/1000*30)
            pe=round(selected[j+6]['startMs']/1000*30) if j+6<len(selected) else end
            pages.append({'text':''.join(w['text'] for w in chunk).strip(),'startMs':ps/30*1000,'endMs':pe/30*1000,'timestampMs':None,'confidence':None,'from_frame':ps,'to_frame':pe})
        beats.append({'index':i,'text':segment,'from_frame':start,'duration_frames':end-start,'captions':pages})
    attribution={'en':'Synthetic narration: OpenAI Cedar. Script and original music: World Arena.','ru':'Синтетическая озвучка: OpenAI Cedar. Сценарий и оригинальная музыка: World Arena.','uk':'Синтетична озвучка: OpenAI Cedar. Сценарій і оригінальна музика: World Arena.','es':'Narración sintética: OpenAI Cedar. Guion y música original: World Arena.'}[m['lang']]
    old=m.get('attribution','');extra=''
    for marker in ['Map data:','Photo:']:
        if marker in old:extra+='\n'+old[old.index(marker):]
    result={**m,'id':ident,'source_id':m['id'],'version_id':'discovery-cedar-v2/'+ident,'voice':'cedar','voice_model':'gpt-4o-mini-tts','voice_revision':3,'voice_tempo':1,'beats':beats,'duration_frames':round(duration*30),'duration_seconds':duration,'mixed_audio':'discovery-cedar/'+mix.name,'file':None,'sha256':None,'status':'ready_to_render','publication_status':'not_uploaded','ready_to_publish':False,'attribution':attribution+extra,'speech_qa':{'word_similarity':a['word_similarity'],'alignment_file':str(R/'alignment'/(ident+'.json')),'human_listening':False},'mix_settings':{'voice_lufs_target':-16,'music_lufs_target':-38,'ducking':True,'speed':1}}
    result.pop('previous_export',None);return result

def main():
    ap=argparse.ArgumentParser();ap.add_argument('--stage',choices=['generate','prepare'],required=True);args=ap.parse_args()
    for sub in ['audio','alignment','mp4','qa']:(R/sub).mkdir(exist_ok=True)
    PUBLIC.mkdir(exist_ok=True)
    rows=[x for x in json.loads((SOURCE/'metadata.json').read_text()) if x['id']!='DiscoveryVoiceBorderUK']
    if (R/'script-revisions.json').exists():
        revised=json.loads((R/'script-revisions.json').read_text())
        rows=[{**m,**revised.get(m['id'],{})} for m in rows]
    if args.stage=='generate':generate(rows);return
    model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(SOURCE/'voices/asr-models'),local_files_only=True)
    results=[json.loads((R/'pilot-metadata.json').read_text())];issues=[]
    for m in rows:
        a=align(m,model)
        try:results.append(prepare(m,a))
        except ValueError as e:issues.append(str(e));print(str(e),flush=True)
        save(R/'metadata.json',results);save(R/'preparation-issues.json',issues)
    save(MOTION/'src/discovery/cedar-batch.json',results)
    print(json.dumps({'prepared':len(results),'issues':issues}),flush=True)

if __name__=='__main__':main()
