import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hoursSince, hungerCheck } from '../src/timing.js';
import { DISTORTIONS } from '../src/distortions.js';

test('hoursSince', () => {
  assert.equal(hoursSince(null, new Date()), null);
  assert.equal(hoursSince(new Date(2026, 0, 1, 8).toISOString(), new Date(2026, 0, 1, 11)), 3);
});

test('hungerCheck', () => {
  assert.equal(hungerCheck({ hours: 4, hadStaple: true }).likelyHungry, true);
  assert.equal(hungerCheck({ hours: 2, hadStaple: true }).likelyHungry, false);
  assert.equal(hungerCheck({ hours: 2.6, hadStaple: false }).likelyHungry, true);
  assert.equal(hungerCheck({ hours: null, hadStaple: true }).likelyHungry, true);
  assert.match(hungerCheck({ hours: 4, hadStaple: true }).message, /過食じゃなくて/);
});

test('DISTORTIONS shape', () => {
  assert.equal(DISTORTIONS.length, 9);
  for (const d of DISTORTIONS) for (const f of ['id', 'name', 'example', 'question']) assert.ok(d[f], f);
});
