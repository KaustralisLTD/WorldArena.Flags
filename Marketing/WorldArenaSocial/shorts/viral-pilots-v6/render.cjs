const r=require('path').resolve(__dirname,'../../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
const fs=require('fs'),path=require('path');
const out=path.resolve(r,'../WorldArenaSocial/shorts/viral-pilots-v6');
(async()=>{const pub='/tmp/worldarena-v6/assets';for(const rel of ['social/jp.png','social/fr.png','social/br.png','viral-six/original-discovery-beat.wav']){const p=path.join(pub,rel);fs.mkdirSync(path.dirname(p),{recursive:true});fs.copyFileSync(path.join(r,'public',rel),p)}
 const serveUrl=await bundle({entryPoint:r+'/src/viral-six-entry.ts',publicDir:pub,outDir:'/tmp/worldarena-v6/bundle'});
 const comps=await getCompositions(serveUrl);const meta=JSON.parse(fs.readFileSync(out+'/metadata.json'));
 if(process.argv.includes('--stills')){for(const id of ['ViralShapeRU','ViralTrackRU','ViralNorthES'])for(const frame of [45,270]){await renderStill({serveUrl,composition:comps.find(c=>c.id===id),frame,output:path.join(out,'qa',`${id}-${frame}.png`)});console.log('STILL',id,frame)}}
 else {for(const m of meta){if(m.status==='export_verified')continue;console.log('RENDER',m.id);await renderMedia({serveUrl,composition:comps.find(c=>c.id===m.id),codec:'h264',outputLocation:m.file,crf:20,concurrency:2});m.status='rendered_pending_validation';fs.writeFileSync(out+'/metadata.json.tmp',JSON.stringify(meta,null,2));fs.renameSync(out+'/metadata.json.tmp',out+'/metadata.json');console.log('DONE',m.id)}}
})().catch(e=>{console.error(e);process.exit(1)});
