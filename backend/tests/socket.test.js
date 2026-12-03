const test = require('node:test');
const assert = require('node:assert');
const http = require('http');

process.env.JWT_SECRET = 'test_secret';

// In-memory fake of the MySQL pool so the chat flow can be tested without a database.
const messages = [];
const incidents = {
  1: { id: 1, user_id: 10, expert_id: 3 },
  2: { id: 2, user_id: 10, expert_id: null },
};
const fakePool = {
  async query(sql, params) {
    if (sql.includes('FROM user_incidents WHERE id')) return [[incidents[params[0]]].filter(Boolean)];
    if (sql.includes('INSERT INTO chat_messages')) {
      messages.push(params);
      return [{ insertId: messages.length }];
    }
    return [[]];
  },
};
const poolPath = require.resolve('../db/pool');
require.cache[poolPath] = { id: poolPath, filename: poolPath, loaded: true, exports: fakePool };

const { io: connect } = require('socket.io-client');
const { initSocket } = require('../chat/socket');
const { signToken } = require('../utils/jwt');

function emitAck(socket, event, ...args) {
  return new Promise((resolve) => socket.emit(event, ...args, resolve));
}

test('chat: auth, access control and message broadcast', async (t) => {
  const server = http.createServer();
  const io = initSocket(server, ['http://localhost']);
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const sockets = [];
  const open = (token) =>
    new Promise((resolve, reject) => {
      const s = connect(url, { auth: { token }, reconnection: false });
      sockets.push(s);
      s.on('connect', () => resolve(s));
      s.on('connect_error', reject);
    });

  t.after(() => {
    sockets.forEach((s) => s.close());
    io.close();
    server.close();
  });

  await assert.rejects(open('not-a-token'), /Unauthorized/);

  const user = await open(signToken({ id: 10, username: 'rahim', type: 'user' }));
  const stranger = await open(signToken({ id: 11, username: 'karim', type: 'user' }));
  const expert = await open(signToken({ id: 3, name: 'Malware Analyst', type: 'expert' }));

  assert.strictEqual((await emitAck(user, 'chat:join', 1)).ok, true);
  assert.strictEqual((await emitAck(stranger, 'chat:join', 1)).ok, false);
  assert.match((await emitAck(user, 'chat:join', 2)).error, /expert is assigned/);
  assert.strictEqual((await emitAck(expert, 'chat:join', 1)).ok, true);

  // sending before joining is refused
  assert.strictEqual((await emitAck(stranger, 'chat:message', { incidentId: 1, message: 'hi' })).ok, false);

  const received = new Promise((resolve) => expert.on('chat:message', resolve));
  const res = await emitAck(user, 'chat:message', { incidentId: 1, message: '  my account was hacked  ' });
  assert.strictEqual(res.ok, true);

  const msg = await received;
  assert.strictEqual(msg.message, 'my account was hacked');
  assert.strictEqual(msg.sender_type, 'user');
  assert.strictEqual(messages.length, 1);

  assert.strictEqual((await emitAck(user, 'chat:message', { incidentId: 1, message: '   ' })).ok, false);
});
