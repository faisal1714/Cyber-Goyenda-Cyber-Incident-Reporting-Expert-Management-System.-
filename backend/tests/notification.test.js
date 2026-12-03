const test = require('node:test');
const assert = require('node:assert');

require.cache[require.resolve('../db/pool')] = {
  id: require.resolve('../db/pool'),
  filename: require.resolve('../db/pool'),
  loaded: true,
  exports: { query: async () => [[]] },
};
const { buildMessage } = require('../services/notificationService');

test('buildMessage describes each status change', () => {
  const incident = { id: 7, type: 'Phishing', username: 'Rahim' };
  assert.match(buildMessage(incident, 'assigned').body, /assigned to a cybersecurity expert/);
  assert.match(buildMessage(incident, 'completed').body, /completed/);
  assert.match(buildMessage(incident, 'submitted').subject, /#7/);
});

test('buildMessage falls back for unknown status', () => {
  const m = buildMessage({ id: 1 }, 'weird');
  assert.match(m.body, /weird/);
  assert.match(m.body, /Unknown/);
});
