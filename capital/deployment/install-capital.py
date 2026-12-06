#!/usr/bin/env python3
"""Install the static quiz into an already-configured capital virtual host."""
import datetime, pathlib, re, subprocess, sys, tarfile
DOMAIN='capital.worldarena.games'
archive=pathlib.Path(sys.argv[1])
config=subprocess.run(['nginx','-T'],capture_output=True,text=True,check=True).stdout
# Parse complete server blocks, including nested location blocks.
blocks=[]
for m in re.finditer(r'\bserver\s*\{',config):
    depth=1;end=m.end()
    while end<len(config) and depth:
        depth+=(config[end]=='{')-(config[end]=='}');end+=1
    block=config[m.end():end-1]
    server_names=re.findall(r'\bserver_name\s+([^;]+);',block)
    if any(DOMAIN in names.split() for names in server_names):blocks.append(block)
roots=set()
for block in blocks:
    # Only server-level roots, not a nested alias or application location.
    depth=0;top=[]
    for ch in block:
        if ch=='{':depth+=1
        elif ch=='}':depth-=1
        elif depth==0:top.append(ch)
    for root in re.findall(r'\broot\s+([^;]+);',''.join(top)):
        roots.add(root.strip().strip('\"\''))
if len(roots)!=1:
    sys.exit('Не найден единственный корень capital.worldarena.games в nginx. Сначала настройте виртуальный хост в панели; файлы не изменены.')
root=pathlib.Path(roots.pop())
if not root.is_absolute() or '$' in str(root) or root==pathlib.Path('/') or 'flags.worldarena.games' in str(root):
    sys.exit('Корень поддомена требует ручной проверки; файлы не изменены.')
# Never write to a directory shared with another domain.
for m in re.finditer(r'\bserver\s*\{',config):
    depth=1;end=m.end()
    while end<len(config) and depth:
        depth+=(config[end]=='{')-(config[end]=='}');end+=1
    block=config[m.end():end-1]
    if any(pathlib.Path(r.strip().strip('\"\''))==root for r in re.findall(r'\broot\s+([^;]+);',block)):
        names=' '.join(re.findall(r'\bserver_name\s+([^;]+);',block)).split()
        if any(n not in (DOMAIN,'www.'+DOMAIN) for n in names):
            sys.exit('Этот каталог используется другим доменом; файлы не изменены.')
root.mkdir(parents=True,exist_ok=True)
if any(root.iterdir()):
    backup=pathlib.Path('/var/backups')/('capital-site-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S')+'.tar.gz')
    with tarfile.open(backup,'w:gz') as t:
        for item in root.iterdir():t.add(item,arcname=item.name)
    print('Резервная копия:',backup)
with tarfile.open(archive) as t:
    for member in t.getmembers():
        target=(root/member.name).resolve()
        if root.resolve() != target and root.resolve() not in target.parents or member.issym() or member.islnk() or not (member.isfile() or member.isdir()):
            sys.exit('Архив содержит неподдерживаемый путь; файлы не изменены.')
    # The archive is locally generated and each entry has been validated above.
    t.extractall(root)
print('Готовый квиз размещён:',root)
print('Откройте https://'+DOMAIN+'/ и проверьте HTTPS в панели хостинга.')
