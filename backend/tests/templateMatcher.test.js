const test = require('node:test');
const assert = require('node:assert');
const { matchTemplate, parseKeywords, STRONG_MATCH_THRESHOLD } = require('../utils/templateMatcher');

const templates = [
  { id: 1, type: 'Phishing', severity: 'Medium', keywords: 'fake login,email scam,otp' },
  { id: 2, type: 'Malware', severity: 'High', keywords: 'virus,trojan,ransomware' },
  { id: 3, type: 'Unknown', severity: 'Unknown', keywords: '' },
];

test('parseKeywords trims, lowercases and drops empties', () => {
  assert.deepStrictEqual(parseKeywords(' Fake Login , ,OTP '), ['fake login', 'otp']);
  assert.deepStrictEqual(parseKeywords(''), []);
  assert.deepStrictEqual(parseKeywords(null), []);
});

test('single keyword hit is a strong match (v1 compatible)', () => {
  const r = matchTemplate('I got a strange OTP message', templates);
  assert.strictEqual(r.template.id, 1);
  assert.strictEqual(r.confidence, 50);
  assert.ok(r.strong);
});

test('more matching keywords means higher confidence', () => {
  const one = matchTemplate('there is a virus', templates);
  const two = matchTemplate('a virus and a trojan', templates);
  assert.ok(two.confidence > one.confidence);
});

test('multi-word keywords add a bonus', () => {
  const r = matchTemplate('it was a fake login page', templates);
  assert.strictEqual(r.confidence, 60);
});

test('best scoring template wins, not the first one', () => {
  const r = matchTemplate('otp requested after virus and trojan found', templates);
  assert.strictEqual(r.template.id, 2);
});

test('no keyword hit returns no template and a weak result', () => {
  const r = matchTemplate('my neighbour plays loud music', templates);
  assert.strictEqual(r.template, null);
  assert.strictEqual(r.confidence, 0);
  assert.strictEqual(r.strong, false);
});

test('empty description / empty templates are handled', () => {
  assert.strictEqual(matchTemplate('', templates).template, null);
  assert.strictEqual(matchTemplate('virus', []).template, null);
  assert.strictEqual(matchTemplate(undefined, undefined).template, null);
});

test('confidence never exceeds 100', () => {
  const big = [{ id: 9, type: 'X', severity: 'High', keywords: 'a b,c d,e f,g h,i j' }];
  const r = matchTemplate('a b c d e f g h i j', big);
  assert.strictEqual(r.confidence, 100);
  assert.ok(r.confidence >= STRONG_MATCH_THRESHOLD);
});
