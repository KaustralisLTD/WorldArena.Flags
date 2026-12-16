const fs=require('fs'),path=require('path'),crypto=require('crypto'),{execFileSync}=require('child_process');
const r=path.resolve(__dirname,'../../RegionMotion');
const {bundle}=require(r+'/node_modules/@remotion/bundler');
const {getCompositions,renderMedia,renderStill}=require(r+'/node_modules/@remotion/renderer');
const save=(p,v)=>{fs.writeFileSync(p+'.tmp',JSON.stringify(v,null,2));fs.renameSync(p+'.tmp',p)};
(async()=>{
 const meta=JSON.parse(fs.readFileSync(__dirname+'/metadata.json')).filter(x=>!process.env.LANG_ONLY||x.lang===process.env.LANG_ONLY);
 const pub=__dirname+'/render-assets';fs.mkdirSync(pub+'/facebook-next',{recursive:true});
 for(const m of meta){const to=pub+'/'+m.mixed_audio;if(!fs.existsSync(to))fs.linkSync(r+'/public/'+m.mixed_audio,to);}
 const serveUrl=await bundle({webpackOverride:c=>({...c,cache:false}),entryPoint:r+'/src/facebook-next-entry.ts',publicDir:pub,outDir:__dirname+'/render-bundle'});
 const browserExecutable=r+'/node_modules/.remotion/chrome-headless-shell/mac-arm64/chrome-headless-shell-mac-arm64/chrome-headless-shell';
 const comps=await getCompositions(serveUrl,{browserExecutable});
 for(const m of meta){
  if(process.env.ONLY_ID&&m.id!==process.env.ONLY_ID)continue;
  const report=__dirname+'/qa/'+m.id+'-export.json';if(fs.existsSync(report)&&fs.existsSync(m.file))continue;
  const composition=comps.find(c=>c.id===m.id);
  for(const frame of [20,m.beats[2].from_frame+20,m.beats[3].from_frame+30])await renderStill({browserExecutable,serveUrl,composition,frame,output:__dirname+'/qa/'+m.id+'-'+frame+'.png',scale:.5});
  await renderMedia({browserExecutable,serveUrl,composition,codec:'h264',outputLocation:m.file,crf:20,concurrency:2});
  const p=JSON.parse(execFileSync('/opt/homebrew/bin/ffprobe',['-v','error','-show_streams','-show_format','-of','json',m.file]));const v=p.streams.find(x=>x.codec_type==='video'),a=p.streams.find(x=>x.codec_type==='audio');
  if(!a||v.width!==1080||v.height!==1920||Number(p.format.duration)<20||Number(p.format.duration)>30)throw Error('Export validation failed '+m.id);
  execFileSync('/opt/homebrew/bin/ffmpeg',['-v','error','-i',m.file,'-f','null','-']);
  save(report,{id:m.id,sha256:crypto.createHash('sha256').update(fs.readFileSync(m.file)).digest('hex'),file:m.file,width:v.width,height:v.height,audio_codec:a.codec_name,duration:Number(p.format.duration),exported_at:new Date().toISOString(),status:'technical_verified_visual_review_required'});console.log('EXPORTED',m.id,Number(p.format.duration));
 }
})().catch(e=>{console.error(e);process.exit(1)});
