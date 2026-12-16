const {bundle}=require('@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require('@remotion/renderer');
const fs=require('fs');const path=require('path');
(async()=>{
const out=path.resolve('../WorldArenaSocial/shorts/series-08-30');
const data=JSON.parse(fs.readFileSync(path.join(out,'metadata.json')));
const renderOut=path.join(out,'photo-v2');fs.mkdirSync(renderOut,{recursive:true});
const serveUrl=await bundle({entryPoint:path.resolve('src/index.ts'),onProgress:()=>{}});
const comps=await getCompositions(serveUrl);
for(const x of data){
 const target=path.join(out,x.file);if(fs.existsSync(target))continue;
 const c=comps.find(c=>c.id===x.composition);
 console.log('RENDER',x.file);
 await renderMedia({serveUrl,composition:c,codec:'h264',outputLocation:target,crf:20,concurrency:4});
 x.status='ready_not_scheduled';fs.writeFileSync(path.join(renderOut,'render-progress.json'),JSON.stringify(data,null,2));
 console.log('DONE',x.file);
}
for(const id of ['ExtendedShort08RU','ExtendedShort08EN','ExtendedShort28RU']){
 await renderStill({serveUrl,composition:comps.find(c=>c.id===id),output:path.join(renderOut,id+'.png'),frame:60});
}
console.log('ALL_DONE');
})().catch(e=>{console.error(e);process.exit(1)});
