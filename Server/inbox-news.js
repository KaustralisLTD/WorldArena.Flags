'use strict';
const crypto = require('node:crypto');
const LANGUAGES = ['ar','bn','ca','cs','de','el','en','es','fil','fr','hi','hu','id','it','ja','ko','nl','pl','pt-BR','ro','ru','sv','ta','te','th','tr','uk','vi','zh-Hans','zh-Hant'];
function initialize(db) {
 db.exec("CREATE TABLE IF NOT EXISTS inbox_news(id TEXT PRIMARY KEY, document TEXT NOT NULL, published_at INTEGER, withdrawn_at INTEGER)");
}
function validate(n) {
 if (!n || !/^[a-z0-9_-]{1,80}$/.test(n.id || '')) throw Error('Invalid news ID');
 if (!['country-facts-settings','friends','navigate'].includes(n.action)) throw Error('Unsupported news action');
 if(n.action==='navigate')require('./news-routes').validateDestination(n.destination);
 else if(n.destination!=null)throw Error('Unexpected destination');
 if (!Array.isArray(n.apps) || !n.apps.length || n.apps.some(a=>!['flags','capitals'].includes(a))) throw Error('Invalid apps');
 if (!n.minimumBuild || n.apps.some(a=>!Number.isSafeInteger(n.minimumBuild[a]) || n.minimumBuild[a]<1)) throw Error('Minimum build required');
 if (n.startsAt!=null && (!Number.isSafeInteger(n.startsAt)||n.startsAt<0)) throw Error('Invalid start');
 if (n.expiresAt!=null && (!Number.isSafeInteger(n.expiresAt)||n.expiresAt <= (n.startsAt||0))) throw Error('Invalid expiry');
 if (n.users!=null && (!Array.isArray(n.users)||!n.users.length||n.users.some(u=>typeof u!=='string'||!u.trim()))) throw Error('Invalid audience');
 if (!n.copy || Object.keys(n.copy).length!==LANGUAGES.length || LANGUAGES.some(l=>!n.copy[l])) throw Error('All 30 languages required');
 for (const l of LANGUAGES) {
  const c=n.copy[l];
  for (const [k,max] of [['title',150],['body',5000],['button',80],['imageAlt',300]]) if(typeof c[k]!=='string'||!c[k].trim()||c[k].length>max) throw Error('Invalid '+l+'.'+k);
  if (typeof c.imagePath!=='string'||!/^\/news\/[a-z0-9_/-]+\/[a-zA-Z0-9-]+\.png$/.test(c.imagePath)||c.imagePath.includes('..')) throw Error('Invalid image path');
 }
 return n;
}
function publish(db,document,now=Date.now()) {
 const n=validate(document);initialize(db);
 const old=db.prepare('SELECT document FROM inbox_news WHERE id=?').get(n.id);
 // A published ID is immutable: edits require a new ID, so read receipts never reset.
 if(old && old.document!==JSON.stringify(n)) throw Error('News ID already exists with different content');
 db.prepare('INSERT OR IGNORE INTO inbox_news(id,document,published_at) VALUES(?,?,?)').run(n.id,JSON.stringify(n),now);
 return n.id;
}
function withdraw(db,id,now=Date.now()) {
 initialize(db);db.prepare('UPDATE inbox_news SET withdrawn_at=? WHERE id=?').run(now,id);
 db.prepare("UPDATE notification_inbox SET read_at=COALESCE(read_at,?) WHERE kind='news' AND target=?").run(now,id);
}
function active(db,now=Date.now()) {
 initialize(db);
 return db.prepare('SELECT * FROM inbox_news WHERE withdrawn_at IS NULL AND published_at IS NOT NULL ORDER BY published_at DESC LIMIT 50').all().map(r=>({...r,news:JSON.parse(r.document)})).filter(r=>(r.news.startsAt||0)<=now && (!r.news.expiresAt||r.news.expiresAt>now));
}
function retire(db,now=Date.now()) {
 initialize(db);
 const all=active(db,now);const ids=new Set(all.map(r=>r.id));
 // Expired/withdrawn messages cannot keep contributing to the badge.
 const old=db.prepare("SELECT id,target FROM notification_inbox WHERE kind='news' AND read_at IS NULL").all();
 const mark=db.prepare('UPDATE notification_inbox SET read_at=? WHERE id=?');
 db.transaction(()=>{for(const r of old)if(!ids.has(r.target))mark.run(now,r.id)})();
 return all;
}
function sync(db,username,req,app,record,now=Date.now()) {
 const all=retire(db,now);
 const capability=req.headers?.['x-inbox-news-version'];
 if(!['1','2'].includes(capability))return new Set();
 const build=Number(req.headers?.['x-app-build']);if(!Number.isSafeInteger(build)||build<1)return new Set();
 const visible=all.filter(r=>(!['friends','navigate'].includes(r.news.action)||capability==='2')&&r.news.apps.includes(app)&&build>=r.news.minimumBuild[app]&&(!r.news.users||r.news.users.includes(username)));
 db.transaction(()=>{for(const r of visible){
  const id='news:'+crypto.createHash('sha256').update(r.id+'\0'+username).digest('hex');
  record(db,username,{id,title:r.news.copy.en.title,body:r.news.copy.en.body,kind:'news',target:r.id,createdAt:r.published_at,details:{news:{action:r.news.action,copy:r.news.copy,...(r.news.destination?{destination:r.news.destination}:{})}}});
 }})();
 return new Set(visible.map(r=>r.id));
}
module.exports={LANGUAGES,initialize,validate,publish,withdraw,active,retire,sync};
