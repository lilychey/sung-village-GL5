import { test } from 'node:test';
import assert from 'node:assert/strict';
import { detectRisk, RESOURCES } from '../src/safety.js';

test('detectRisk', () => {
  assert.equal(detectRisk('もう死にたい'), 'crisis');
  assert.equal(detectRisk('自分が 嫌'), 'distress');
  assert.equal(detectRisk('おなかすいた'), null);
  assert.equal(detectRisk('最悪、消えたい'), 'crisis');
  assert.equal(detectRisk(''), null);
  assert.equal(detectRisk(undefined), null);
});

test('RESOURCES', () => {
  assert.ok(RESOURCES.some(r => r.tel === '0120-279-338'));
  assert.ok(RESOURCES.some(r => r.tel === '119'));
});
