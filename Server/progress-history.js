// Core calendar sync is independent of marketing consent. Merge days atomically;
// retries and out-of-order uploads cannot delete history or award anything twice.
function installProgressHistory(app, users, authenticate) {
  const sql = users.db;
  sql.exec(`CREATE TABLE IF NOT EXISTS progress_calendar (
    username TEXT NOT NULL, day TEXT NOT NULL, played INTEGER NOT NULL DEFAULT 0,
    frozen INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(username,day));
    CREATE TABLE IF NOT EXISTS progress_devices (
    username TEXT NOT NULL, device_id TEXT NOT NULL, revision INTEGER NOT NULL,
    snapshot_json TEXT NOT NULL, PRIMARY KEY(username,device_id));`);
  const day = sql.prepare(`INSERT INTO progress_calendar VALUES(?,?,?,?)
    ON CONFLICT(username,day) DO UPDATE SET played=MAX(played,excluded.played),frozen=MAX(frozen,excluded.frozen)`);
  const snapshot = sql.prepare(`INSERT INTO progress_devices VALUES(?,?,?,?)
    ON CONFLICT(username,device_id) DO UPDATE SET revision=excluded.revision,snapshot_json=excluded.snapshot_json
    WHERE excluded.revision > progress_devices.revision`);
  const merge = sql.transaction((owner, body) => {
    for (const date of body.progress.playedDates) day.run(owner,date,1,0);
    for (const date of body.progress.frozenDates) day.run(owner,date,0,1);
    snapshot.run(owner,body.deviceID,body.revision,JSON.stringify(body.progress));
  });
  app.post('/api/v1/progress/calendar', (req,res) => {
    const auth = authenticate(req);
    if (!auth) return res.status(401).json({error:'Unauthorized'});
    if (!validEnvelope(req.body)) return res.status(400).json({error:'Invalid progress'});
    merge(auth.username, req.body);
    res.json({revision:req.body.revision});
  });
}
function validEnvelope(body) {
  if (!body || typeof body.deviceID !== 'string' || !/^[a-zA-Z0-9-]{16,64}$/.test(body.deviceID)
      || !Number.isSafeInteger(body.revision) || body.revision < 1) return false;
  const p = body.progress;
  if (!p || !['streak','totalGamesPlayed','xp'].every(k => Number.isSafeInteger(p[k]) && p[k] >= 0)
      || typeof p.timezone !== 'string' || p.timezone.length > 100) return false;
  return ['playedDates','frozenDates'].every(k => Array.isArray(p[k]) && p[k].length <= 40000
    && p[k].every(d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
      && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().slice(0,10) === d));
}
module.exports = {installProgressHistory,validEnvelope};
