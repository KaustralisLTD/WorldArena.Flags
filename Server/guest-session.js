const crypto = require('crypto');
function initialize(store) {
  store.db.exec(`CREATE TABLE IF NOT EXISTS guest_credentials (
    credential_hash TEXT PRIMARY KEY,
    username TEXT NOT NULL UNIQUE REFERENCES users(username) ON UPDATE CASCADE ON DELETE CASCADE
  )`);
}
function openGuest(store, credential, meta = {}) {
  if (typeof credential !== 'string' || !/^[a-f0-9]{64}$/.test(credential)) return {error:'invalid_guest_credential'};
  const hash = crypto.createHash('sha256').update(credential).digest('hex');
  return store.db.transaction(() => {
    let row = store.db.prepare('SELECT username FROM guest_credentials WHERE credential_hash=?').get(hash);
    if (!row) {
      let index = 0, username = 'Player';
      const taken = store.db.prepare('SELECT 1 FROM users WHERE LOWER(username)=LOWER(?)');
      while (taken.get(username)) { index += 1; username = 'Player' + String(index).padStart(2, '0'); }
      let code;
      do { code = crypto.randomBytes(6).toString('hex').toUpperCase(); }
      while (store.db.prepare('SELECT 1 FROM users WHERE friend_code=?').get(code));
      store.db.prepare('INSERT INTO users(username,friend_code) VALUES(?,?)').run(username,code);
      store.db.prepare('INSERT INTO guest_credentials(credential_hash,username) VALUES(?,?)').run(hash,username);
      row = {username};
    }
    const user = store.db.prepare('SELECT username,friend_code,is_registered,email,auth_provider FROM users WHERE username=?').get(row.username);
    // A guest secret must never grant access after this identity is upgraded to an account.
    if (!user || user.is_registered || user.email || (user.auth_provider && user.auth_provider !== 'guest')) return {error:'guest_upgraded'};
    return {ok:true,token:store.createSession(user.username,meta),user:{username:user.username,friendCode:user.friend_code},awardedRegistrationBonus:false};
  }).immediate();
}
function install(app,store,sessionMeta) {
  initialize(store);
  app.post('/api/v1/auth/guest', (req,res) => {
    try {
      const result = openGuest(store,req.body?.credential,sessionMeta(req));
      return res.status(result.error ? 400 : 200).json(result);
    } catch (_) { return res.status(500).json({error:'guest_session_failed'}); }
  });
}
module.exports={initialize,openGuest,install};
