'use strict';
const fs=require('node:fs'),path=require('node:path'),https=require('node:https');
const news=require('./inbox-news');
function atLeast(actual,required){
 if(!/^\d+(\.\d+){0,2}$/.test(actual||'')||!/^\d+(\.\d+){0,2}$/.test(required||''))return false;
 const a=actual.split('.').map(Number),b=required.split('.').map(Number);
 for(let i=0;i<3;i++){if((a[i]||0)!==(b[i]||0))return (a[i]||0)>(b[i]||0)}return true;
}
function lookup(appID,country){return new Promise((resolve,reject)=>{
 const url=new URL('https://itunes.apple.com/lookup');url.searchParams.set('id',appID);url.searchParams.set('country',country);url.searchParams.set('entity','software');
 const request=https.get(url,{headers:{Accept:'application/json'}},response=>{
  if(response.statusCode!==200){response.resume();reject(Error('App Store lookup HTTP '+response.statusCode));return}
  let body='';response.on('data',chunk=>{body+=chunk;if(body.length>1000000)request.destroy(Error('App Store response too large'))});
  response.on('error',reject);response.on('end',()=>{try{resolve(JSON.parse(body))}catch(error){reject(error)}});
 });request.setTimeout(6000,()=>request.destroy(Error('App Store lookup timeout')));request.on('error',reject);
})}
function createGate({baseDir=__dirname,fetchStore=lookup,now=Date.now,logger=console}={}){
 const cache=new WeakMap();
 return async function ensurePublished(db,app){
  let state=cache.get(db);if(!state){state={};cache.set(db,state)}
  if(state[app]?.pending)return state[app].pending;
  if(state[app]?.next>now())return {status:'cached'};
  const entry=state[app]={next:now()+15*60*1000};
  entry.pending=(async()=>{
   const policy=JSON.parse(fs.readFileSync(path.join(baseDir,'news-release-policy.json'),'utf8'))[app];
   if(!policy||policy.enabled!==true)return {status:'disabled'};
   const document=news.validate(JSON.parse(fs.readFileSync(path.join(baseDir,'news-drafts/map-guide-v1.json'),'utf8')));
   if(document.id!==policy.campaignID||!document.apps.includes(app)||document.users)throw Error('Invalid public campaign policy');
   news.initialize(db);
   if(db.prepare('SELECT id FROM inbox_news WHERE id=?').get(document.id))return {status:'already-published'};
   const results=await Promise.all(policy.countries.map(country=>fetchStore(policy.appID,country)));
   const publicEverywhere=results.every(result=>result.results?.some(item=>String(item.trackId)===policy.appID&&item.bundleId===policy.bundleID&&atLeast(item.version,policy.minimumVersion)));
   if(!publicEverywhere)return {status:'waiting-for-release'};
   for(const copy of Object.values(document.copy)){
    const image=fs.readFileSync(path.join(baseDir,'public',copy.imagePath));
    if(!image.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error('Missing valid news screenshot');
   }
   db.transaction(()=>{news.publish(db,document,now());for(const id of policy.testCampaigns)news.withdraw(db,id,now());news.retire(db,now())})();
   logger.log('[InboxNews] Public campaign enabled after App Store release:',app,document.id);
   return {status:'published'};
  })().catch(error=>{logger.warn('[InboxNews] Release check deferred:',error.message);return {status:'deferred'}}).finally(()=>{delete entry.pending});
  return entry.pending;
 };
}
module.exports={atLeast,createGate,ensurePublished:createGate()};
