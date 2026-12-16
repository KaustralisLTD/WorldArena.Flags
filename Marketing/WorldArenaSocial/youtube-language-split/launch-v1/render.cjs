const path=require('path'),fs=require('fs');
const r=path.resolve(__dirname,'../../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
(async()=>{const pub='/tmp/worldarena-language-launch/assets';fs.mkdirSync(pub+'/viral-six',{recursive:true});fs.copyFileSync(r+'/public/viral-six/original-discovery-beat.wav',pub+'/viral-six/original-discovery-beat.wav');
const serveUrl=await bundle({entryPoint:r+'/src/language-launch-entry.ts',publicDir:pub,outDir:'/tmp/worldarena-language-launch/bundle'});const comps=await getCompositions(serveUrl);const meta=JSON.parse(fs.readFileSync(__dirname+'/metadata.json'));
for(const m of meta){const composition=comps.find(c=>c.id===m.id);if(process.argv.includes('--stills')){for(const frame of [180,300])await renderStill({serveUrl,composition,frame,output:__dirname+'/qa/'+m.id+'-'+frame+'.png'});console.log('STILLS',m.id)}else{if(m.status==='export_verified')continue;await renderMedia({serveUrl,composition,codec:'h264',outputLocation:m.file,crf:20,concurrency:2});console.log('RENDERED',m.id);m.status='rendered_pending_validation';fs.writeFileSync(__dirname+'/metadata.json.tmp',JSON.stringify(meta,null,2));fs.renameSync(__dirname+'/metadata.json.tmp',__dirname+'/metadata.json');}}})().catch(e=>{console.error(e);process.exit(1)});
