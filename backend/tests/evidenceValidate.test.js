const test = require('node:test');
const assert = require('node:assert');
const { validateEvidence } = require('../utils/evidenceValidate');

const HASH = 'a'.repeat(64);

test('accepts valid metadata and normalises the hash', () => {
  const r = validateEvidence({ evidence_type: 'screenshot', original_filename: 'chat.png', sha256: HASH.toUpperCase(), size_bytes: 1024 });
  assert.ok(r.ok);
  assert.strictEqual(r.value.sha256, HASH);
});

test('rejects bad type, bad hash, negative size, oversize text, empty entry', () => {
  assert.ok(!validateEvidence({ evidence_type: 'virus', description: 'x' }).ok);
  assert.ok(!validateEvidence({ description: 'x', sha256: 'zzz' }).ok);
  assert.ok(!validateEvidence({ description: 'x', size_bytes: -5 }).ok);
  assert.ok(!validateEvidence({ description: 'x'.repeat(1001) }).ok);
  assert.ok(!validateEvidence({}).ok);
  assert.ok(!validateEvidence({ description: 'x', captured_at: 'not a date' }).ok);
});

test('a link or description alone is enough (e.g. a URL as evidence)', () => {
  assert.ok(validateEvidence({ evidence_type: 'url', external_reference: 'https://example.com/fake-page' }).ok);
});
