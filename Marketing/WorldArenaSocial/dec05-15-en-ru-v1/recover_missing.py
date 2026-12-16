"""At most two controlled recoveries after successful independent API calls.
No audio was received; server-side charging remains unknown. Preserve that evidence.
"""
import json,shutil,sys,types
from pathlib import Path
import produce as p
R=p.R;archive=R/'archive/failed-requests';archive.mkdir(parents=True,exist_ok=True)
ids=sys.argv[1:];selected=[]
for ident in ids:
 pending=R/'audio'/(ident+'.pending.json');wav=pending.with_name(ident+'.wav')
 if wav.exists():continue
 prior=archive/(ident+'-attempt1.json')
 if prior.exists():prior=archive/(ident+'-attempt2.json')
 if prior.exists():continue
 d=json.loads(pending.read_text())
 if d.get('status')!='transport_failed_unknown_result':continue
 shutil.copy2(pending,prior)
 d.update(status='controlled_retry_after_transport_failure',reason='No response or audio received. Independent speech requests succeeded. One bounded recovery; prior server-side outcome/charge remains unknown.',prior_attempt=str(prior))
 p.save(pending,d);selected.append(next(m for m in p.rows if m['id']==ident))
p.a=types.SimpleNamespace(skip_unresolved=False,continue_timeouts=True)
p.generate(selected)
