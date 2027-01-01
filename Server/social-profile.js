'use strict';
function clean(value) {
 if(typeof value !== 'string')return '';
 return Array.from(value.normalize('NFC').replace(/[\p{Cc}\p{Cf}\/\\@?#%]/gu,' ').replace(/\s+/gu,' ').trim()).slice(0,25).join('').trim();
}
function uniqueName(db,requested,owner=null){
 const base=clean(requested)||'Player';
 const reserved=new Set();
 for(const user of db.prepare('SELECT username,display_name FROM users').iterate()){
  if(user.username===owner)continue;
  for(const name of [user.username,user.display_name])if(name)reserved.add(name.normalize('NFC').toLowerCase());
 }
 for(let n=0;;n++){
  const suffix=n ? String(n).padStart(2,'0') : '';
  const candidate=Array.from(base).slice(0,25-suffix.length).join('').trimEnd()+suffix;
  if(!reserved.has(candidate.toLowerCase()))return candidate;
 }
}
function initialize(db){
 db.exec(`CREATE TABLE IF NOT EXISTS auth_identities(provider TEXT NOT NULL,subject TEXT NOT NULL,username TEXT NOT NULL REFERENCES users(username),created_at TEXT NOT NULL DEFAULT (datetime('now')),PRIMARY KEY(provider,subject));
 CREATE TABLE IF NOT EXISTS auth_identity_links(id INTEGER PRIMARY KEY,provider TEXT NOT NULL,subject TEXT NOT NULL,from_username TEXT,to_username TEXT NOT NULL,created_at TEXT NOT NULL DEFAULT (datetime('now')));`);
}
function resolve(db,identity,{intent='login',currentUsername=null,displayName=null}={}){
 initialize(db);
 return db.transaction(()=>{
  const {provider,subject,email}=identity;
  const preferred=clean(identity.name) || clean(displayName);
  let rewardGranted=false;
  if(!['apple','google'].includes(provider)||!subject)throw Error('invalid_identity');
  let owner=db.prepare('SELECT username FROM auth_identities WHERE provider=? AND subject=?').get(provider,subject)?.username;
  // Migrate only a verified same-provider email, never client-supplied profile data.
  if(!owner&&email){
   const legacy=db.prepare('SELECT username FROM users WHERE lower(email)=? AND auth_provider=?').get(email,provider);
   if(legacy){
    const linked=db.prepare('SELECT 1 FROM auth_identities WHERE username=? AND provider=?').get(legacy.username,provider);
    if(linked)throw Error('account_link_required');
    owner=legacy.username;
   }
  }
  if(intent==='link'){
   if(!currentUsername)throw Error('authentication_required');
   if(owner&&owner!==currentUsername)throw Error('identity_in_use');
   owner=currentUsername;
  }
  if(!owner){
   if(intent!=='create')throw Error('account_not_found');
   // Same email with another login method requires proof of the existing account.
   if(email&&db.prepare('SELECT 1 FROM users WHERE lower(email)=?').get(email))throw Error('account_link_required');
   // Upgrade only a credential-backed guest authenticated by this request.
   // Keep the existing foreign keys, friend code and offline progress.
   const guest=currentUsername && db.prepare(`SELECT u.* FROM users u
     JOIN guest_credentials g ON g.username=u.username
     WHERE u.username=? AND u.auth_provider='guest' AND NOT u.is_registered AND u.email IS NULL`).get(currentUsername);
   if(guest){
    owner=guest.username;
    const custom=guest.display_name && guest.display_name!==owner ? guest.display_name : null;
    const name=uniqueName(db,custom || preferred || owner,owner);
    db.prepare('UPDATE users SET email=?,auth_provider=?,is_registered=1,registration_reward_granted=1,display_name=? WHERE username=?').run(email,provider,name,owner);
    db.prepare('DELETE FROM guest_credentials WHERE username=?').run(owner);
    db.prepare('DELETE FROM auth_sessions WHERE username=?').run(owner);
   }else{
    owner=uniqueName(db,preferred);
    const code=require('node:crypto').randomBytes(6).toString('hex').toUpperCase();
    db.prepare('INSERT INTO users(username,friend_code,email,auth_provider,is_registered,registration_reward_granted,display_name) VALUES(?,?,?,?,1,1,?)').run(owner,code,email,provider,owner);
   }
   rewardGranted=true;
  }else if(intent!=='link' && preferred && /^player_?(?:[a-f0-9]{10,}|[0-9]{7,})$/i.test(owner)){
   // Repair legacy generated labels only if nobody has chosen a display name.
   db.prepare('UPDATE users SET display_name=? WHERE username=? AND (display_name IS NULL OR display_name=username)').run(uniqueName(db,preferred,owner),owner);
  }
  const known=db.prepare('SELECT 1 FROM auth_identities WHERE provider=? AND subject=?').get(provider,subject);
  if(!known){
   db.prepare('INSERT INTO auth_identities(provider,subject,username) VALUES(?,?,?)').run(provider,subject,owner);
   db.prepare('INSERT INTO auth_identity_links(provider,subject,to_username) VALUES(?,?,?)').run(provider,subject,owner);
  }
  return {...db.prepare('SELECT username,email,friend_code,display_name FROM users WHERE username=?').get(owner),rewardGranted};
 }).immediate();
}
module.exports={clean,uniqueName,initialize,resolve};
