#!/usr/bin/env python3
"""Rebuild the three independently deployed pages without shipping unrelated site changes."""
from pathlib import Path
import shutil,subprocess,tempfile
repo=Path(__file__).resolve().parents[2]
stage=Path(tempfile.mkdtemp(prefix='wa-capital-interior-build-'));web=stage/'web';(web/'pages').mkdir(parents=True)
for folder in ['src','styles']:shutil.copytree(repo/'capital'/folder,web/folder)
shutil.copytree(repo/'shared',stage/'shared')
for name in ['package.json','tsconfig.json','next-env.d.ts','postcss.config.js','tailwind.config.js']:
 if (repo/'capital'/name).exists():shutil.copy2(repo/'capital'/name,web/name)
for name in ['_app.tsx','_document.tsx','settings.tsx','about.tsx','statistics.tsx']:shutil.copy2(repo/'capital/pages'/name,web/'pages'/name)
(web/'node_modules').symlink_to(repo/'capital/node_modules',target_is_directory=True)
(web/'next.config.js').write_text("module.exports={output:'export',trailingSlash:true,reactStrictMode:true,assetPrefix:'/_wa-capital-interior-20261108-v1',generateBuildId:async()=> 'wa-capital-interior-20261108-v1',webpack:config=>{config.cache=false;return config},images:{unoptimized:true},eslint:{ignoreDuringBuilds:true}};\n")
subprocess.run(['node',str(web/'node_modules/next/dist/bin/next'),'build'],cwd=web,check=True)
release=stage/'release';(release/'_wa-capital-interior-20261108-v1').mkdir(parents=True)
shutil.copytree(web/'out/_next',release/'_wa-capital-interior-20261108-v1/_next')
for route in ['settings','about','statistics']:shutil.copytree(web/'out'/route,release/route)
for name in ['worldarena-social-links.v2.js','worldarena-interior-navigation.v1.js']:shutil.copy2(repo/'capital/public'/name,release/name)
print('Review this build before deployment:',release)
print('On the server: python3 install-interior-pages.py <release-directory>')
