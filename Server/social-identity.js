'use strict';
const {createRemoteJWKSet,jwtVerify}=require('jose');
const providers={
 apple:{issuer:'https://appleid.apple.com',keys:createRemoteJWKSet(new URL('https://appleid.apple.com/auth/keys'))},
 google:{issuer:['https://accounts.google.com','accounts.google.com'],keys:createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))}
};
async function verifyIdentity(provider,token,audiences,keySet=providers[provider]?.keys){
 const config=providers[provider];
 if(!config||typeof token!=='string'||token.length>16000||!audiences?.[provider]?.length)throw Error('invalid_identity');
 const {payload}=await jwtVerify(token,keySet,{issuer:config.issuer,audience:audiences[provider],algorithms:['RS256'],requiredClaims:['sub','iat','exp'],clockTolerance:5});
 if(typeof payload.sub!=='string'||!payload.sub||payload.sub.length>255)throw Error('invalid_identity');
 const verified=payload.email_verified===true||payload.email_verified==='true';
 return {provider,subject:payload.sub,name:payload.name,email:verified&&typeof payload.email==='string'?payload.email.trim().toLowerCase():null};
}
const {initialize,resolve}=require('./social-profile');
function install(app,store,authenticate,sessionMeta,audiences){
 initialize(store.db);
 app.post('/api/v1/auth/social-session',async(req,res)=>{
  try{
   const intent=req.body?.intent||'login';if(!['login','create','link'].includes(intent))return res.status(400).json({error:'invalid_intent'});
   const current=authenticate(req);
   if(intent==='link'&&!current)return res.status(401).json({error:'authentication_required'});
   const identity=await verifyIdentity(req.body?.provider,req.body?.identityToken,audiences);
   const user=resolve(store.db,identity,{intent,currentUsername:intent==='link'||!current?.is_registered ? current?.username : null,displayName:req.body?.displayName});
   const token=store.createSession(user.username,sessionMeta(req));
   res.set('Cache-Control','no-store').json({ok:true,token,user:{username:user.username,email:user.email,friendCode:user.friend_code,displayName:user.display_name},awardedRegistrationBonus:user.rewardGranted});
  }catch(error){
   const code=['account_not_found','account_link_required','identity_in_use','authentication_required'].includes(error.message)?error.message:'invalid_identity';
   res.status(code==='invalid_identity'||code==='authentication_required'?401:409).json({error:code});
  }
 });
}
module.exports={verifyIdentity,initialize,resolve,install};
