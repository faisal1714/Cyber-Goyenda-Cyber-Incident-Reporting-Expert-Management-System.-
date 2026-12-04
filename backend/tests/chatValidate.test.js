const test = require('node:test');
const assert = require('node:assert');
const { cleanMessage, actorName, MAX_LENGTH } = require('../chat/validate');

test('cleanMessage trims valid text', () => {
  assert.strictEqual(cleanMessage('  hello  '), 'hello');
});

test('cleanMessage rejects empty, non-string and too long text', () => {
  assert.strictEqual(cleanMessage('   '), null);
  assert.strictEqual(cleanMessage(42), null);
  assert.strictEqual(cleanMessage(undefined), null);
  assert.strictEqual(cleanMessage('x'.repeat(MAX_LENGTH + 1)), null);
  assert.strictEqual(cleanMessage('x'.repeat(MAX_LENGTH)), 'x'.repeat(MAX_LENGTH));
});

test('actorName picks the right display name per role', () => {
  assert.strictEqual(actorName({ type: 'user', username: 'rahim' }), 'rahim');
  assert.strictEqual(actorName({ type: 'expert', name: 'Malware Analyst' }), 'Malware Analyst');
  assert.strictEqual(actorName({ type: 'admin', username: 'root' }), 'Admin (root)');
});
