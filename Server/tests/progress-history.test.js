const {test} = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const Database = require('better-sqlite3');
const {installProgressHistory} = require('../progress-history');
test('offline days merge after reconnect; retries, old uploads and accounts stay isolated', async () => {
 const db = new Database(':memory:');
 const app = express(); app.use(express.json());
 installProgressHistory(app,{db},req => req.headers.authorization ? {username:req.headers.authorization} : null);
 const server = app.listen(0,'127.0.0.1');
 await new Promise(resolve=>server.once('listening',resolve));
 const call = async (owner,body) => {
  const r = await fetch(`http://127.0.0.1:${server.address().port}/api/v1/progress/calendar`,{
   method:'POST',headers:{'Content-Type':'application/json',...(owner?{Authorization:owner}:{})},body:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
 };
 const first={deviceID:'11111111-1111-1111-1111-111111111111',revision:1,
  progress:{playedDates:['2025-01-01','2026-12-01'],frozenDates:['2026-11-30'],streak:2,totalGamesPlayed:9,xp:450,timezone:'Europe/Madrid'}};
 try {
  assert.equal((await call(null,first)).status,401);
  assert.equal((await call('alice',{...first,progress:{...first.progress,playedDates:['2026-02-31']}})).status,400);
  const newer={...first,revision:2,progress:{...first.progress,playedDates:[...first.progress.playedDates,'2026-12-02'],streak:3}};
  assert.equal((await call('alice',newer)).body.revision,2);
  assert.equal((await call('alice',newer)).status,200);
  assert.equal((await call('alice',first)).status,200);
  assert.equal(db.prepare('SELECT count(*) n FROM progress_calendar WHERE username=?').get('alice').n,4);
  const stored=db.prepare('SELECT * FROM progress_devices WHERE username=?').get('alice');
  assert.equal(stored.revision,2); assert.equal(JSON.parse(stored.snapshot_json).streak,3);
  await call('bob',first);
  assert.equal(db.prepare('SELECT count(*) n FROM progress_calendar WHERE username=?').get('bob').n,3);
  const otherDevice={...first,deviceID:'22222222-2222-2222-2222-222222222222',progress:{...first.progress,playedDates:['2026-11-30']}};
  await call('alice',otherDevice);
  const repaired=db.prepare('SELECT * FROM progress_calendar WHERE username=? AND day=?').get('alice','2026-11-30');
  assert.equal(repaired.played,1); assert.equal(repaired.frozen,1);
  assert.equal(db.prepare('SELECT count(*) n FROM progress_calendar WHERE username=?').get('alice').n,4);
 } finally {server.close();db.close();}
});
