const path=require('path'),fs=require('fs');
const r=path.resolve(__dirname,'../../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
(async()=>{const pub='/tmp/worldarena-adaptations/assets';fs.mkdirSync(pub+'/viral-six',{recursive:true});fs.copyFileSync(r+'/public/viral-six/original-discovery-beat.wav',pub+'/viral-six/original-discovery-beat.wav');
const serveUrl=await bundle({entryPoint:r+'/src/language-adaptations-entry.ts',publicDir:pub,outDir:'/tmp/worldarena-adaptations/bundle'});const comps=await getCompositions(serveUrl);const composition=comps.find(c=>c.id==='AdaptRepairENv1');
for(const frame of [60,210,330]) await renderStill({serveUrl,composition,frame,output:__dirname+'/qa/AdaptRepairENv1-'+frame+'.png'});
await renderMedia({serveUrl,composition,codec:'h264',outputLocation:__dirname+'/mp4/AdaptRepairENv1.mp4',crf:20,concurrency:2});console.log('RENDERED AdaptRepairENv1');})().catch(e=>{console.error(e);process.exit(1)});
