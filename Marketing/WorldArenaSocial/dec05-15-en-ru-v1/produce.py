"""Bounded authorized 66-video December Cedar production, resumable without duplicate requests."""
import sys,json,re,os,hashlib,subprocess,math,shutil,urllib.request,urllib.error,argparse,difflib
from pathlib import Path
from datetime import datetime,timezone
R=Path(__file__).resolve().parent
OLD=R.parent/'youtube-language-split/discovery-voice-v1/voice-quality-v2'
sys.path.insert(0,str(OLD));import produce_batch as old
old.R=R
old.ENV=R.parent/'.env.local'
M=R.parents[1]/'RegionMotion';PUBLIC=R/'render-assets';PUBLIC.mkdir(exist_ok=True)
FF=old.FF;save=old.save
rows=json.loads((R/'scripts.json').read_text())
def stamp():return datetime.now(timezone.utc).isoformat()
def generate(items):
 consecutive_timeouts=0
 match=re.search(r'^\s*(?:export\s+)?OPENAI_API_KEY\s*=\s*(.+?)\s*$',old.ENV.read_text(),re.M)
 if not match:raise SystemExit('Authorized credential unavailable')
 key=match.group(1).strip().strip('\"\'')
 for m in items:
  ident=m['id'];wav=R/'audio'/(ident+'.wav');report=wav.with_suffix('.json');pending=wav.with_suffix('.pending.json')
  if wav.exists() and report.exists():continue
  if pending.exists() and json.loads(pending.read_text()).get('status') not in ['dns_failure_verified_no_connection','credential_replaced_after_confirmed_401','controlled_retry_after_transport_failure']:
   if a.skip_unresolved:print('SKIP_UNRESOLVED',ident,flush=True);continue
   raise SystemExit('Unconfirmed prior request: '+ident)
  if shutil.disk_usage(R).free<800*1024**2:raise SystemExit('Disk guard before request')
  body={'model':'gpt-4o-mini-tts','voice':'cedar','input':m['voiceover'],'response_format':'wav','instructions':f"Speak only the supplied text in natural native {old.LANG[m['lang']]}, authentic pronunciation and word stress. "+old.STYLE+' Deliver the complete text in about 25 seconds. Keep the first sentence short and arresting, then explain clearly. Do not add any words. No music or sound effects.'}
  save(pending,{'status':'request_started','id':ident,'at':stamp(),'input_sha256':hashlib.sha256(m['voiceover'].encode()).hexdigest()})
  req=urllib.request.Request('https://api.openai.com/v1/audio/speech',data=json.dumps(body).encode(),headers={'Content-Type':'application/json','Authorization':'Bearer '+key,'OpenAI-Project':old.PROJECT})
  try:
   with urllib.request.urlopen(req,timeout=90) as res:raw=res.read();rid=res.headers.get('x-request-id')
  except urllib.error.HTTPError as e:
   save(pending,{'status':'failed','http_status':e.code,'at':stamp()});raise SystemExit('API HTTP '+str(e.code)) from None
  except urllib.error.URLError as e:
   dns='nodename nor servname provided' in str(e.reason) or 'Name or service not known' in str(e.reason)
   save(pending,{'status':'dns_failure_verified_no_connection' if dns else 'transport_failed_unknown_result','at':stamp()});raise SystemExit('Network unavailable; no blind request retry') from None
  except TimeoutError:
   save(pending,{'status':'transport_failed_unknown_result','reason':'response_timeout','at':stamp()});consecutive_timeouts+=1
   if a.continue_timeouts and consecutive_timeouts<2:print('TIMEOUT_SKIPPED_NO_RETRY',ident,flush=True);continue
   raise SystemExit('Speech response timed out; result unknown, no automatic retry') from None
  consecutive_timeouts=0
  wav.write_bytes(raw);secs=float(old.probe(wav)['format']['duration'])
  save(report,{'id':ident,'voice':'cedar','model':body['model'],'input':m['voiceover'],'project_id':old.PROJECT,'request_id':rid,'seconds':secs,'sha256':hashlib.sha256(raw).hexdigest(),'at':stamp(),'cost_not_returned':True})
  save(pending,{'status':'completed','at':stamp()});print('VOICE',ident,round(secs,3),flush=True)
def prepare(items):
 from faster_whisper import WhisperModel
 model=WhisperModel('small',device='cpu',compute_type='int8',cpu_threads=4,download_root=str(OLD.parent/'voices/asr-models'),local_files_only=True)
 existing={m['id']:m for m in json.loads((R/'metadata.json').read_text())} if (R/'metadata.json').exists() else {}
 issues=[]
 for m in items:
  ident=m['id'];wav=R/'audio'/(ident+'.wav')
  if not wav.exists():continue
  if ident in existing and existing[ident]['voiceover']==m['voiceover'] and existing[ident].get('cta_visual_only')==m.get('cta_visual_only') and existing[ident].get('narration_script')==m.get('narration_script'):continue
  a=old.align(m,model)
  # Align only genuinely spoken text. Optional silent CTA is a separate visual card.
  spoken=m.get('narration_script',m['voiceover']);source=[w for w in spoken.split() if old.norm(w)];words=a['recognized_words']
  matcher=difflib.SequenceMatcher(None,[old.norm(w) for w in source],[old.norm(w['text']) for w in words],autojunk=False);starts=[None]*len(source)
  for tag,i,j,x,y in matcher.get_opcodes():
   if tag=='equal':
    for k,l in zip(range(i,j),range(x,y)):starts[k]=words[l]['start']
   elif i<j and x<y:
    low=words[x]['start'];high=words[y-1]['end']
    for k in range(i,j):starts[k]=low+(high-low)*(k-i)/(j-i)
  anchors=[(-1,0.0)]+[(i,t) for i,t in enumerate(starts) if t is not None]+[(len(starts),a['seconds'])]
  for (i,t),(j,u) in zip(anchors,anchors[1:]):
   for k in range(i+1,j):starts[k]=t+(u-t)*(k-i)/(j-i)
  a['captions']=[{'text':(' ' if i else '')+w,'startMs':starts[i]*1000,'endMs':min(a['seconds'],starts[i+1] if i+1<len(source) else a['seconds'])*1000,'timestampMs':None,'confidence':None} for i,w in enumerate(source)]
  a['source_text']=spoken;a['word_similarity']=round(matcher.ratio(),3)
  final_align=R/'final-alignment';final_align.mkdir(exist_ok=True);save(final_align/(ident+'.json'),a)
  dur=max(20,math.ceil((a['seconds']+(2 if m.get('cta_visual_only') else .25))*30)/30)
  if dur>30:issues.append({'id':ident,'issue':'duration_over_30','seconds':a['seconds']});continue
  if a['seconds']<12:issues.append({'id':ident,'issue':'incomplete_short_take','seconds':a['seconds']});continue
  review=m.get('speech_review',{})
  reviewed=review.get('status')=='verified_by_second_transcript' and review.get('audio_sha256')==hashlib.sha256(wav.read_bytes()).hexdigest()
  if a['word_similarity']<.8 and not reviewed:issues.append({'id':ident,'issue':'low_asr_similarity','ratio':a['word_similarity']});continue
  # Lossy mix only, preserve lossless original, no huge intermediate stereo WAVs.
  mix=PUBLIC/(ident+'-mix.m4a')
  filt=f'[0:a]loudnorm=I=-16:TP=-1.5:LRA=9,apad,atrim=0:{dur},asplit=2[v][sc];[1:a]loudnorm=I=-38:TP=-9:LRA=7,atrim=0:{dur},afade=t=in:d=0.4,afade=t=out:st={dur-1.2}:d=1.2[m0];[m0][sc]sidechaincompress=threshold=0.04:ratio=4:attack=15:release=250[m];[v][m]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.8414:level=0[out]'
  old.run([FF,'-v','error','-nostdin','-y','-i',str(wav),'-stream_loop','-1','-i',str(M/'public/viral-six/original-discovery-beat.wav'),'-filter_complex',filt,'-map','[out]','-t',str(dur),'-ar','48000','-ac','2','-c:a','aac','-b:a','192k',str(mix)])
  caps=a['captions'];beats=[];offset=0
  for i,seg in enumerate(m['segments']):
   if i==4 and m.get('cta_visual_only'):
    beats.append({'index':i,'text':seg,'from_frame':round(a['seconds']*30),'duration_frames':max(1,round((dur-a['seconds'])*30)),'captions':[],'visual_only':True});continue
   count=len([w for w in seg.split() if old.norm(w)]);selected=caps[offset:offset+count];offset+=count
   start=0 if i==0 else round(selected[0]['startMs']*.03);end=round(caps[offset]['startMs']*.03) if offset<len(caps) else round((a['seconds'] if m.get('cta_visual_only') else dur)*30)
   pages=[]
   for j in range(0,len(selected),5):
    chunk=selected[j:j+5];ps=start if j==0 else round(chunk[0]['startMs']*.03);pe=round(selected[j+5]['startMs']*.03) if j+5<len(selected) else end
    pages.append({'text':''.join(w['text'] for w in chunk).strip(),'from_frame':ps,'to_frame':max(ps+1,pe),'startMs':ps/30*1000,'endMs':max(ps+1,pe)/30*1000,'timestampMs':None,'confidence':None})
   beats.append({'index':i,'text':seg,'from_frame':start,'duration_frames':max(1,end-start),'captions':pages})
  q={'word_similarity':a['word_similarity'],'alignment_file':str(R/'final-alignment'/(ident+'.json')),'human_listening':False,'last_spoken_words':' '.join(w['text'] for w in a['recognized_words'][-8:])}
  n={**m,'beats':beats,'duration_frames':round(dur*30),'duration_seconds':dur,'mixed_audio':mix.name,'file':str(R/'mp4'/(ident+'.mp4')),'status':'ready_to_render','speech_qa':q,'voice_model':'gpt-4o-mini-tts','voice_tempo':1}
  existing[ident]=n
  if a['word_similarity']<.8 and not reviewed:issues.append({'id':ident,'issue':'low_asr_similarity','ratio':a['word_similarity']})
  save(R/'metadata.json',[existing[x['id']] for x in rows if x['id'] in existing]);save(R/'preparation-issues.json',issues)
  print('PREPARED',ident,'duration',dur,'similarity',a['word_similarity'],flush=True)
 save(R/'metadata.json',[existing[x['id']] for x in rows if x['id'] in existing]);save(R/'preparation-issues.json',issues)
 (M/'src/december').mkdir(exist_ok=True)
 save(M/'src/december/data.json',list(existing.values()))
 print('PREPARE_TOTAL',len(existing),'ISSUES',json.dumps(issues),flush=True)
if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('stage',choices=['generate','prepare']);ap.add_argument('--limit',type=int);ap.add_argument('--id');ap.add_argument('--lang');ap.add_argument('--after-id');ap.add_argument('--skip-unresolved',action='store_true');ap.add_argument('--continue-timeouts',action='store_true');a=ap.parse_args()
 selected=[m for m in rows if (not a.id or m['id']==a.id) and (not a.lang or m['lang']==a.lang)]
 if a.after_id:
  index=next(i for i,m in enumerate(rows) if m['id']==a.after_id)
  allowed={m['id'] for m in rows[index+1:]};selected=[m for m in selected if m['id'] in allowed]
 if a.limit:selected=selected[:a.limit]
 (generate if a.stage=='generate' else prepare)(selected)
