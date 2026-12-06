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
 return {provider,subject:payload.sub,email:verified&&typeof payload.email==='string'?payload.email.trim().toLowerCase():null};
}
function initialize(db){
 db.exec(`CREATE TABLE IF NOT EXISTS auth_identities(provider TEXT NOT NULL,subject TEXT NOT NULL,username TEXT NOT NULL REFERENCES users(username),created_at TEXT NOT NULL DEFAULT (datetime('now')),PRIMARY KEY(provider,subject));
 CREATE TABLE IF NOT EXISTS auth_identity_links(id INTEGER PRIMARY KEY,provider TEXT NOT NULL,subject TEXT NOT NULL,from_username TEXT,to_username TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
}
function resolve(db,identity,{intent='login',currentUsername=null,displayName=null}={}){
 initialize(db);
 return db.transaction(()=>{
  const {provider,subject,email}=identity;
  let rewardGranted=false;
  if(!['apple','google'].includes(provider)||!subject)throw Error('invalid_identity');
  let owner=db.prepare('SELECT username FROM auth_identities WHERE provider=? AND subject=?').get(provider,subject)?.username;
  // Migrate only a verified same-provider email, never client-supplied profile data.
  if(!owner&&email)owner=db.prepare('SELECT username FROM users WHERE lower(email)=? AND auth_provider=?').get(email,provider)?.username;
  if(intent==='link'){
   if(!currentUsername)throw Error('authentication_required');
   if(owner&&owner!==currentUsername)throw Error('identity_in_use');
   owner=currentUsername;
  }
  if(!owner){
   if(intent!=='create')throw Error('account_not_found');
   // Same email with another login method requires proof of the existing account.
   if(email&&db.prepare('SELECT 1 FROM users WHERE lower(email)=?').get(email))throw Error('account_link_required');
   const crypto=require('node:crypto');
   owner='Player_'+crypto.randomBytes(6).toString('hex');
   const friendCode=crypto.randomBytes(8).toString('hex').toUpperCase();
   const name=typeof displayName==='string'&&displayName.trim()?displayName.trim().slice(0,80):owner;
   db.prepare('INSERT INTO users(username,friend_code,email,auth_provider,is_registered,registration_reward_granted,display_name) VALUES(?,?,?,?,1,1,?)').run(owner,friendCode,email,provider,name);
   rewardGranted=true;
  }
  const known=db.prepare('SELECT 1 FROM auth_identities WHERE provider=? AND subject=?').get(provider,subject);
  if(!known){
   db.prepare('INSERT INTO auth_identities(provider,subject,username) VALUES(?,?,?)').run(provider,subject,owner);
   db.prepare('INSERT INTO auth_identity_links(provider,subject,to_username) VALUES(?,?,?)').run(provider,subject,owner);
  }
  return {...db.prepare('SELECT username,email,friend_code FROM users WHERE username=?').get(owner),rewardGranted};
 })();
}
function install(app,store,authenticate,sessionMeta,audiences){
 initialize(store.db);
 app.post('/api/v1/auth/social-session',async(req,res)=>{
  try{
   const intent=req.body?.intent||'login';if(!['login','create','link'].includes(intent))return res.status(400).json({error:'invalid_intent'});
   const current=intent==='link'?authenticate(req):null;
   if(intent==='link'&&!current)return res.status(401).json({error:'authentication_required'});
   const identity=await verifyIdentity(req.body?.provider,req.body?.identityToken,audiences);
   const user=resolve(store.db,identity,{intent,currentUsername:current?.username,displayName:req.body?.displayName});
   const token=store.createSession(user.username,sessionMeta(req));
   res.set('Cache-Control','no-store').json({ok:true,token,user:{username:user.username,email:user.email,friendCode:user.friend_code},awardedRegistrationBonus:user.rewardGranted});
  }catch(error){
   const code=['account_not_found','account_link_required','identity_in_use','authentication_required'].includes(error.message)?error.message:'invalid_identity';
   res.status(code==='invalid_identity'||code==='authentication_required'?401:409).json({error:code});
  }
 });
}
module.exports={verifyIdentity,initialize,resolve,install};
