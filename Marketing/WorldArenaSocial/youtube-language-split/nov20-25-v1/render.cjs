const fs=require('fs'),path=require('path'),crypto=require('crypto');
const r=path.resolve(__dirname,'../../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
const {execFileSync}=require('child_process');
const save=(p,v)=>{fs.writeFileSync(p+'.tmp',JSON.stringify(v,null,2));fs.renameSync(p+'.tmp',p)};
(async()=>{
 const pub='/tmp/worldarena-nov20/assets';fs.mkdirSync(pub+'/viral-six',{recursive:true});fs.copyFileSync(r+'/public/viral-six/original-discovery-beat.wav',pub+'/viral-six/original-discovery-beat.wav');
 fs.mkdirSync(pub+'/capital-fixes',{recursive:true});for(const f of ['cy.png','no.png','se.png'])fs.copyFileSync(r+'/public/capital-fixes/'+f,pub+'/capital-fixes/'+f);
 const serveUrl=await bundle({webpackOverride:c=>({...c,cache:false}),entryPoint:r+'/src/nov20-entry.ts',publicDir:pub,outDir:'/tmp/worldarena-nov20/bundle'});
 const browserExecutable=r+'/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell';
 const comps=await getCompositions(serveUrl,{browserExecutable});const meta=JSON.parse(fs.readFileSync(__dirname+'/metadata.json'));let report=fs.existsSync(__dirname+'/export-report.json')?JSON.parse(fs.readFileSync(__dirname+'/export-report.json')):[];
 for(const lang of ['en','ru','uk'])for(const m of meta.filter(m=>m.lang===lang)){
  if(m.sha256&&fs.existsSync(m.file))continue;
  const composition=comps.find(c=>c.id===m.id);
  for(const frame of [90,360])await renderStill({browserExecutable,serveUrl,composition,frame,output:__dirname+'/qa/'+m.id+'-'+frame+'.png'});
  await renderMedia({browserExecutable,serveUrl,composition,codec:'h264',outputLocation:m.file,crf:20,concurrency:4});
  const probe=JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',m.file]));
  const v=probe.streams.find(s=>s.codec_type==='video'),a=probe.streams.find(s=>s.codec_type==='audio');if(!a||v.width!==1080||v.height!==1920||Math.abs(Number(probe.format.duration)-15)>.1)throw Error('Probe failed '+m.id);
  m.sha256=crypto.createHash('sha256').update(fs.readFileSync(m.file)).digest('hex');m.status='exported_pending_visual_qa';m.exported_at=new Date().toISOString();
  report.push({id:m.id,sha256:m.sha256,file:m.file,video:{width:v.width,height:v.height,codec:v.codec_name},audio:{codec:a.codec_name,sample_rate:a.sample_rate},duration:probe.format.duration,exported_at:m.exported_at});save(__dirname+'/export-report.json',report);save(__dirname+'/metadata.json',meta);console.log('EXPORTED',m.id);
 }
})().catch(e=>{console.error(e);process.exit(1)});
