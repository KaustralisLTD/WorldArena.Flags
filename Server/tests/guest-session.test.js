const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {initialize,openGuest}=require('../guest-session');
function fixture(run) {
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'guest-session-'));
 process.env.DUEL_DB_PATH=path.join(dir,'test.db');const file=require.resolve('../db');delete require.cache[file];const store=require('../db');
 try { initialize(store);run(store); } finally {store.db.close();delete require.cache[file];fs.rmSync(dir,{recursive:true,force:true});}
}
test('guests receive sequential unique names and different real public codes',()=>fixture(store=>{
 const a=openGuest(store,'a'.repeat(64)),b=openGuest(store,'b'.repeat(64)),c=openGuest(store,'c'.repeat(64));
 assert.equal(a.user.username,'Player');assert.equal(b.user.username,'Player01');assert.equal(c.user.username,'Player02');
 assert.notEqual(a.user.friendCode,b.user.friendCode);assert.equal(store.getUserByFriendCode(a.user.friendCode).username,'Player');
 assert.equal(store.getSession(a.token).username,'Player');
}));
test('existing names are reserved case-insensitively and suffix grows beyond 99',()=>fixture(store=>{
 for(let i=0;i<101;i++) {const username=i===0?'player':'player'+String(i).padStart(2,'0');store.registerUser({username,userId:username});}
 assert.equal(openGuest(store,'a'.repeat(64)).user.username,'Player101');
}));
test('reopening renews session but keeps code, progress and relationships',()=>fixture(store=>{
 const first=openGuest(store,'a'.repeat(64)),other=openGuest(store,'b'.repeat(64));
 store.db.prepare('UPDATE users SET xp=1234 WHERE username=?').run(first.user.username);
 store.db.prepare('INSERT INTO friendships(user_username,friend_username) VALUES(?,?)').run(first.user.username,other.user.username);
 const again=openGuest(store,'a'.repeat(64));assert.deepEqual(again.user,first.user);assert.notEqual(again.token,first.token);
 assert.equal(store.db.prepare('SELECT xp FROM users WHERE username=?').get(first.user.username).xp,1234);
 assert.equal(store.getFriends(first.user.username).length,1);
 assert.equal(store.db.prepare('SELECT count(*) AS n FROM users').get().n,2);
 assert.notEqual(store.db.prepare('SELECT credential_hash FROM guest_credentials LIMIT 1').get().credential_hash,'a'.repeat(64));
}));
test('invalid credentials do not create players or sessions',()=>fixture(store=>{
 for(const c of [undefined,'Player','a'.repeat(63),{},'Z'.repeat(64)])assert.ok(openGuest(store,c).error);
 assert.equal(store.db.prepare('SELECT count(*) AS n FROM users').get().n,0);
}));
test('guest secret cannot reopen an upgraded account',()=>fixture(store=>{
 const a=openGuest(store,'a'.repeat(64));store.db.prepare('UPDATE users SET is_registered=1 WHERE username=?').run(a.user.username);
 assert.equal(openGuest(store,'a'.repeat(64)).error,'guest_upgraded');
}));

test('guest endpoint is installed and returns a real session without social sign-in',()=>fixture(store=>{
 let handler;require('../guest-session').install({post(route,fn){assert.equal(route,'/api/v1/auth/guest');handler=fn;}},store,()=>({}));
 const res={status(n){this.code=n;return this;},json(body){this.body=body;return this;}};
 handler({body:{credential:'d'.repeat(64)}},res);assert.equal(res.code,200);assert.equal(store.getSession(res.body.token).username,'Player');
}));
