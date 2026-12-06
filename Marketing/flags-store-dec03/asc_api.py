import sys,json,urllib.request,urllib.error,importlib.util
from pathlib import Path
p=str(Path(__file__).resolve().parents[2]/'scripts/sync_gamecenter_achievements.py')
s=importlib.util.spec_from_file_location('helper',p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m)
def api(path,method='GET',body=None):
 token=m.make_jwt_via_openssl('KKAL3J897X','7bcc1b1b-f871-4951-aadd-2d15c4fec061',Path('/Users/spilberg/Downloads/AuthKey_KKAL3J897X.p8.txt'))
 req=urllib.request.Request('https://api.appstoreconnect.apple.com/v1/'+path,data=json.dumps(body).encode() if body else None,headers={'Authorization':'Bearer '+token,'Content-Type':'application/json'},method=method)
 try:
  with urllib.request.urlopen(req,timeout=60) as r:return json.load(r) if r.status!=204 else {}
 except urllib.error.HTTPError as e:raise RuntimeError(str(e.code)+' '+e.read().decode()[:1500])
