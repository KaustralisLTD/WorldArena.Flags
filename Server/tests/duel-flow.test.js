// Run actual route handlers against SQLite in memory. No sockets, push or player data.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const serverDir = path.resolve(__dirname, '..');
const sourceDir = process.env.DUEL_TEST_SOURCE ? path.resolve(process.env.DUEL_TEST_SOURCE) : serverDir;
const dependencies = createRequire(path.join(serverDir, 'server.js'));
function load(file, customRequire) {
  const module = { exports: {} };
  let code = fs.readFileSync(path.join(sourceDir, file), 'utf8');
  if (file === 'db.js') code = code.replace('new Database(dbPath)', "new Database(':memory:')");
  vm.runInNewContext(code, { module, exports: module.exports, require: customRequire, __dirname: serverDir,
    process: { env: {} }, console: { log() {}, warn() {}, error() {} }, Buffer, URL, setTimeout, clearTimeout }, { filename: file });
  return module.exports;
}
test('challenge survives sender completion; recipient accepts, resumes and submits identical questions', () => {
  const store = load('db.js', dependencies);
  const routes = new Map();
  const app = { use() {}, listen() {}, get(route, handler) { routes.set('GET '+route, handler); }, post(route, handler) { routes.set('POST '+route, handler); } };
  for (const method of ['patch', 'delete', 'put']) app[method] = (route, handler) => routes.set(method.toUpperCase()+' '+route, handler);
  const express = Object.assign(() => app, { json: () => () => {}, static: () => () => {} });
  load('server.js', name => {
    if (name === './db') return store;
    if (name === 'express') return express;
    if (name === 'cors') return () => () => {};
    if (name === 'dotenv') return { config() {} };
    if (name.includes('mailgun') || name.includes('push')) return {};
    return dependencies(name);
  });
  function request(method, route, user, body = {}, token) {
    const res = { statusCode: 200, set() {}, status(code) { this.statusCode = code; return this; }, json(value) { this.body = value; return this; } };
    routes.get(method+' '+route)({ headers: { 'x-user-id': user, authorization: token ? 'Bearer '+token : '' }, body, query: { userId: user } }, res);
    return res;
  }
  try {
    store.registerUser({ userId: 'senderqa', username: 'senderqa' });
    store.registerUser({ userId: 'receiverqa', username: 'receiverqa' });
    const questions = [{ correctCountryId: 'ua', optionCountryIds: ['ua','fr','jp','de'] }];
    const created = request('POST', '/api/v1/duel/challenge', 'senderqa', { opponentId: 'receiverqa', seed: 42, challengerName: 'Sender', duelQuestionsPayload: questions });
    assert.equal(created.statusCode, 201);
    const challengeId = created.body.challengeId;
    const sent = request('POST', '/api/v1/duel/submit', 'senderqa', { challengeId, side: 'challenger', score: 1, elapsedMs: 1000 });
    assert.equal(sent.body.status, 'challenger_completed');
    const inbox = request('GET', '/api/v1/duel/incoming', 'receiverqa');
    assert.equal(inbox.body.challenges[0].id, challengeId);
    assert.equal(JSON.stringify(inbox.body.challenges[0].duelQuestionsPayload), JSON.stringify(questions));
    assert.equal(request('POST', '/api/v1/duel/accept', 'unrelatedqa', { challengeId }).statusCode, 403);
    const accepted = request('POST', '/api/v1/duel/accept', 'receiverqa', { challengeId });
    assert.equal(accepted.statusCode, 200);
    assert.equal(JSON.stringify(accepted.body.duelQuestionsPayload), JSON.stringify(questions));
    assert.equal(request('POST', '/api/v1/duel/accept', 'receiverqa', { challengeId }).statusCode, 200);
    const final = request('POST', '/api/v1/duel/submit', 'receiverqa', { challengeId, side: 'opponent', score: 0, elapsedMs: 1500 });
    assert.equal(final.body.status, 'completed');
    assert.equal(final.body.winner, 'challenger');
    assert.equal(request('GET', '/api/v1/duel/incoming', 'receiverqa').body.challenges.length, 0);
    assert.equal(request('POST', '/api/v1/duel/accept', 'receiverqa', { challengeId }).statusCode, 400);

    const history = '/api/v1/duel/history';
    assert.equal(request('GET', history, 'senderqa').statusCode, 401);
    const read = username => request('GET', history, 'unrelatedqa', {}, store.createSession(username)).body.results;
    const reverse = { challengerId: 'ReceiverQA', challengerName: 'Another display name', opponentId: 'senderqa', opponentName: 'Alias', seed: 1 };
    store.createChallenge({ ...reverse, id: 'pending' });
    for (let i = 0; i < 51; ++i) {
      store.createChallenge({ ...reverse, id: 'reverse'+i });
      store.db.prepare("UPDATE duel_challenges SET status='completed', challenger_score=2, opponent_score=2, challenger_time_ms=1300, opponent_time_ms=1150, created_at=datetime('now','-90 days') WHERE id=?").run('reverse'+i);
    }
    const a = read('senderqa');
    const b = read('receiverqa');
    assert.equal(a.length, 52);
    assert.equal(b.length, 52);
    assert.equal(a[0].id, challengeId);
    assert.equal(a[1].myTimeMs, 1150);
    for (const [i, match] of a.entries()) {
      assert.equal(match.id, b[i].id);
      assert.equal(match.opponentId.toLowerCase(), 'receiverqa');
      assert.equal(b[i].opponentId, 'senderqa');
      assert.equal(match.myScore, b[i].opponentScore);
      assert.equal(match.myTimeMs, b[i].rivalTimeMs);
      assert.equal(match.iWon, true);
      assert.equal(b[i].iWon, false);
    }
    store.registerUser({ userId: 'otherqa', username: 'otherqa' });
    assert.equal(read('otherqa').length, 0);
    const outgoing = request('GET', '/api/v1/duel/outgoing', 'receiverqa').body.challenges;
    assert.equal(outgoing.length, 1);
    assert.equal(outgoing[0].opponentId, 'senderqa');
    // A real rematch with stale local profile names must still belong to these two accounts.
    const send = (route, player, body) => request('POST', '/api/v1/duel/'+route, 'stale-name', body, store.createSession(player));
    const rematch = send('challenge', 'receiverqa', { opponentId: 'senderqa', seed: 8, challengerName: 'Alias' });
    assert.equal(rematch.statusCode, 201);
    const id = rematch.body.challengeId;
    send('submit', 'receiverqa', { challengeId: id, side: 'challenger', score: 2 });
    assert.equal(send('accept', 'senderqa', { challengeId: id }).statusCode, 200);
    send('submit', 'senderqa', { challengeId: id, side: 'opponent', score: 1 });
    const first = read('senderqa');
    const second = read('receiverqa');
    assert.equal(first.length, 53);
    assert.equal(second.length, 53);
    assert.equal(first.filter(c => c.iWon).length, 52);
    assert.equal(second.filter(c => c.iWon).length, 1);
    assert.equal(first.find(c => c.id === id).iWon, false);
    assert.equal(second.find(c => c.id === id).iWon, true);
  } finally { store.db.close(); }
});
