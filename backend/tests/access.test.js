const test = require('node:test');
const assert = require('node:assert');

// Avoid opening a real DB pool: stub the pool module before requiring the service.
require.cache[require.resolve('../db/pool')] = {
  id: require.resolve('../db/pool'),
  filename: require.resolve('../db/pool'),
  loaded: true,
  exports: { query: async () => [[]] },
};
const { canAccess } = require('../services/incidentAccess');

const incident = { id: 5, user_id: 10, expert_id: 3 };

test('owner user can access, other user cannot', () => {
  assert.ok(canAccess({ type: 'user', id: 10 }, incident));
  assert.ok(!canAccess({ type: 'user', id: 11 }, incident));
});

test('only the assigned expert can access', () => {
  assert.ok(canAccess({ type: 'expert', id: 3 }, incident));
  assert.ok(!canAccess({ type: 'expert', id: 4 }, incident));
});

test('admin can access any incident', () => {
  assert.ok(canAccess({ type: 'admin', id: 1 }, incident));
});

test('missing actor / incident / unknown type are denied', () => {
  assert.ok(!canAccess(null, incident));
  assert.ok(!canAccess({ type: 'user', id: 10 }, null));
  assert.ok(!canAccess({ type: 'guest', id: 1 }, incident));
});
