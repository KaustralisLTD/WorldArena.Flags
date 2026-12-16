const fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const {bundle}=require('@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require('@remotion/renderer');
(async()=>{
const base=path.resolve('../WorldArenaSocial/shorts/series-08-30');
const rows=JSON.parse(fs.readFileSync(path.join(base,'cross-platform-plan.json'))).filter(x=>x.platform==='instagram'&&x.day>=9);
const out=path.join(base,'instagram-soft-v1');fs.mkdirSync(out,{recursive:true});
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts')});
const comps=await getCompositions(serveUrl);
for(const row of rows){
const id=`ExtendedShort${String(row.day).padStart(2,'0')}${row.lang.toUpperCase()}`;
const original=comps.find(x=>x.id===id);const inputProps={...original.props,theme:'soft'};const c={...original,props:inputProps};
const name=`short-${String(row.day).padStart(2,'0')}-${row.lang}.mp4`;
const target=path.join(out,name),silent=path.join(out,'silent-'+name);
if(fs.existsSync(target))continue;
if(row.day===9){await renderStill({serveUrl,composition:c,inputProps,output:path.join(out,`preview-${row.lang}.png`),frame:60});}
await renderMedia({serveUrl,composition:c,inputProps,codec:'h264',outputLocation:silent,crf:20,concurrency:4});
execFileSync('/opt/homebrew/bin/ffmpeg',['-y','-i',silent,'-i',path.join(base,'meta-music-v1',name),'-map','0:v:0','-map','1:a:0','-c','copy','-movflags','+faststart',target],{stdio:'ignore'});
fs.unlinkSync(silent);
console.log('READY '+name);
fs.writeFileSync(path.join(out,'progress.json'),JSON.stringify({updated_at:new Date().toISOString(),completed:fs.readdirSync(out).filter(n=>n.endsWith('.mp4')),total:rows.length},null,2));
}
})().catch(e=>{console.error(e);process.exit(1)});
