const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const r=path.resolve(__dirname,'../../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
const save=(p,v)=>{fs.writeFileSync(p+'.tmp',JSON.stringify(v,null,2));fs.renameSync(p+'.tmp',p)};
(async()=>{
const pub='/tmp/worldarena-discovery/assets';fs.mkdirSync(pub,{recursive:true});
fs.cpSync(r+'/public/discovery-voice',pub+'/discovery-voice',{recursive:true});fs.mkdirSync(pub+'/viral-six',{recursive:true});fs.copyFileSync(r+'/public/viral-six/original-discovery-beat.wav',pub+'/viral-six/original-discovery-beat.wav');
const serveUrl=await bundle({webpackOverride:c=>({...c,cache:false}),entryPoint:r+'/src/discovery-entry.ts',publicDir:pub,outDir:'/tmp/worldarena-discovery/bundle'});
const browserExecutable=r+'/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell';
const comps=await getCompositions(serveUrl,{browserExecutable});const meta=JSON.parse(fs.readFileSync(__dirname+'/metadata.json'));let report=fs.existsSync(__dirname+'/export-report.json')?JSON.parse(fs.readFileSync(__dirname+'/export-report.json')):[];
for(const m of meta){
 if(process.env.ONLY_ID && m.id!==process.env.ONLY_ID)continue;
 const composition=comps.find(c=>c.id===m.id);
 const frames=[25,m.beats[2].from_frame+24,m.beats[3].from_frame+25];
 for(const frame of frames)await renderStill({browserExecutable,serveUrl,composition,frame,output:__dirname+'/qa/'+m.id+'-'+frame+'.png',scale:.5});
 if(process.env.STILLS_ONLY)continue;
 if(m.sha256&&fs.existsSync(m.file))continue;
 await renderMedia({browserExecutable,serveUrl,composition,codec:'h264',outputLocation:m.file,crf:21,concurrency:3});
 const probe=JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',m.file]));const v=probe.streams.find(s=>s.codec_type==='video'),a=probe.streams.find(s=>s.codec_type==='audio');
 if(!a||v.width!==1080||v.height!==1920||Number(probe.format.duration)<20||Number(probe.format.duration)>30)throw Error('Probe failed '+m.id);
 m.sha256=crypto.createHash('sha256').update(fs.readFileSync(m.file)).digest('hex');m.status='exported_pending_qa';m.exported_at=new Date().toISOString();
 report.push({id:m.id,sha256:m.sha256,file:m.file,width:v.width,height:v.height,audio_codec:a.codec_name,duration:probe.format.duration,exported_at:m.exported_at});save(__dirname+'/export-report.json',report);save(__dirname+'/metadata.json',meta);console.log('EXPORTED',m.id);
}
})().catch(e=>{console.error(e);process.exit(1)});
