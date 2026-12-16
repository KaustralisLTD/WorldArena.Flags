import json
from pathlib import Path
R=Path(__file__).resolve().parent
S=R.parents[2]/'RegionMotion'/'src'/'discovery'
rows=json.loads((R/'metadata.json').read_text())
credits={
'en':'Voice: Piper alba, Alba corpus (University of Edinburgh), CC BY 4.0: https://datashare.ed.ac.uk/handle/10283/3270 ; https://creativecommons.org/licenses/by/4.0/ . Synthetic narration generated from our script.',
'es':'Voz sintética: Piper sharvard, corpus Sharvard (Universidad de Edimburgo), CC BY 3.0: https://datashare.ed.ac.uk/handle/10283/574 ; https://creativecommons.org/licenses/by/3.0/ . Narración generada a partir de nuestro guion.',
'ru':'Синтетическая озвучка: Piper denis, данные OHF Voice, CC0. Оригинальный сценарий World Arena.',
'uk':'Синтетична озвучка: Piper ukrainian_tts, дані OHF Voice, CC0. Оригінальний сценарій World Arena.'}
photo='Photo: James Southorn, “Church of the Assumption, Slovenia”, CC BY 2.0. https://commons.wikimedia.org/wiki/File:Church_of_the_Assumption,_Slovenia.jpg ; https://creativecommons.org/licenses/by/2.0/ . Cropped, resized and animated.'
for m in rows:
 credit=credits[m['lang']].replace('Piper denis','Piper dmitri') if m.get('voice_model')=='ru-dmitri' else credits[m['lang']]
 m['attribution']=credit+ ('\n'+photo if m['topic']=='Bled' else '')+ ('\nMap data: Natural Earth, public domain.' if m['topic']=='Border' else '')
 if m['attribution'] not in m['description']:m['description']+='\n\n'+m['attribution']
 m['native_audit_required']=True;m['ready_to_publish']=False
(R/'metadata.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
(S/'data.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
root="import React from 'react';\nimport {Composition} from 'remotion';\nimport {DiscoveryVideo} from './Video';\nexport const DiscoveryRoot=()=> <>\n"
for m in rows:root+=f'<Composition id="{m["id"]}" component={{DiscoveryVideo}} width={{1080}} height={{1920}} fps={{30}} durationInFrames={{{m["duration_frames"]}}} defaultProps={{{{id:"{m["id"]}"}}}}/>\n'
(S/'Root.tsx').write_text(root+'</>;\n')
(S.parent/'discovery-entry.ts').write_text("import {registerRoot} from 'remotion';\nimport {DiscoveryRoot} from './discovery/Root';\nregisterRoot(DiscoveryRoot);\n")
print('20 compositions registered')
