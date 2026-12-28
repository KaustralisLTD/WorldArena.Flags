#!/usr/bin/env python3
"""Install ONLY the separate World Arena portal; preserve both game hosts."""
import pathlib, re, shutil, subprocess, sys, tarfile, time
archive=pathlib.Path(sys.argv[1]);root=pathlib.Path('/var/www/worldarena-hub');site=pathlib.Path('/etc/nginx/sites-available/worldarena-hub');enabled=pathlib.Path('/etc/nginx/sites-enabled/worldarena-hub')
configuration=subprocess.run(['nginx','-T'],capture_output=True,text=True,check=True).stdout
if not site.exists() and re.search(r'server_name\s+[^;]*(?<![\w.])(?:www\.)?worldarena\.games(?:\s|;)',configuration):
 raise SystemExit('An existing worldarena.games virtual host needs inspection. No changes made; do not replace game hosts.')
if site.exists():
 content=site.read_text()
 if 'flags.worldarena.games' in content or 'capital.worldarena.games' in content or str(root) not in content:
  raise SystemExit('Unexpected portal configuration; no changes made.')
backup=pathlib.Path('/var/backups')/('worldarena-hub-'+str(int(time.time())));backup.mkdir(parents=True)
if root.exists():shutil.copytree(root,backup/'website',symlinks=True)
if site.exists():shutil.copy2(site,backup/'nginx.conf')
root.mkdir(parents=True,exist_ok=True)
with tarfile.open(archive) as bundle:
 for member in bundle.getmembers():
  target=(root/member.name).resolve()
  # The App Store URL is the only permitted link in the portal archive.
  privacy_alias=(member.name in ('privacy.html','./privacy.html') and member.issym()
                 and member.linkname=='privacy-policy.html')
  if not target.is_relative_to(root.resolve()) or (member.issym() and not privacy_alias) or member.islnk():raise SystemExit('Unsafe archive entry.')
 bundle.extractall(root,filter='data')
# Public static files must be readable by nginx, regardless of Mac source modes.
for entry in [root, *root.rglob('*')]:
 if entry.is_dir():entry.chmod(0o755)
 elif entry.is_file():entry.chmod(0o644)
created=not site.exists()
if created:
 site.write_text('''server {
    listen 80;
    listen [::]:80;
    server_name worldarena.games www.worldarena.games;
    root /var/www/worldarena-hub;
    index index.html;
    location / { try_files $uri $uri/ =404; }
}
''')
if not enabled.exists():enabled.symlink_to(site)
test=subprocess.run(['nginx','-t'])
if test.returncode:
 if created:
  enabled.unlink(missing_ok=True);site.unlink(missing_ok=True)
 else:shutil.copy2(backup/'nginx.conf',site)
 if (backup/'website').exists():shutil.rmtree(root);shutil.copytree(backup/'website',root,symlinks=True)
 raise SystemExit('nginx check failed; portal configuration rolled back.')
subprocess.run(['systemctl','reload','nginx'],check=True)
print('World Arena portal installed separately. Backup:',backup)
print('After DNS points here, enable HTTPS: certbot --nginx -d worldarena.games -d www.worldarena.games')
