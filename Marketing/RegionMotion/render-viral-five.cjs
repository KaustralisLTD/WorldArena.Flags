const {bundle}=require('@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require('@remotion/renderer');
const fs=require('fs'),path=require('path');
(async()=>{
 const out=path.resolve('../WorldArenaSocial/shorts/viral-pilots-v5');
 const meta=JSON.parse(fs.readFileSync(path.join(out,'metadata.json')));
 const publicDir=path.join(out,'render-assets');
 for(const rel of ['social/br.png','social/jp.png','capital-fixes/se.png','viral-pilots/original-challenge-beat.wav']){const target=path.join(publicDir,rel);fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(path.resolve('public',rel),target);}
 const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts'),publicDir,onProgress:()=>{}});
 const comps=await getCompositions(serveUrl);
 if(process.argv.includes('--stills')){
  for(const id of ['ViralCountRU','ViralScrambleRU','ViralSprintES'])for(const frame of [30,180]){
   await renderStill({serveUrl,composition:comps.find(c=>c.id===id),output:path.join(out,`${id}-${frame}.png`),frame});console.log('STILL',id,frame)
  }
 }else{
  for(const x of meta){
   if(x.status==='export_verified'&&fs.existsSync(x.file))continue;
   console.log('RENDER',x.id);
   await renderMedia({serveUrl,composition:comps.find(c=>c.id===x.id),codec:'h264',outputLocation:x.file,crf:20,concurrency:2});
   x.status='rendered_pending_validation';const temp=path.join(out,'metadata.json.tmp');fs.writeFileSync(temp,JSON.stringify(meta,null,2));fs.renameSync(temp,path.join(out,'metadata.json'));console.log('DONE',x.id)
  }
 }
})().catch(e=>{console.error(e);process.exit(1)});
