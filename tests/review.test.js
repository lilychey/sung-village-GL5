import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weeklySummary } from '../src/review.js';

const at = (d, h) => new Date(2026, 0, d, h).toISOString();
const now = new Date(2026, 0, 3, 23);

test('long gaps count daytime only', () => {
  const meals = [{ time: at(3, 9) }, { time: at(3, 12) }, { time: at(3, 18) }];
  assert.equal(weeklySummary(meals, [], now).longGaps, 1);
  assert.equal(weeklySummary([{ time: at(2, 21) }, { time: at(3, 8) }], [], now).longGaps, 0);
});

test('distortions and triggers ranked', () => {
  const sos = [{ time: at(3, 10), distortionIds: ['should', 'fortune'] }, { time: at(3, 11), distortionIds: ['should'], likelyHungry: true }];
  const s = weeklySummary([{ time: at(3, 9), isBinge: true, triggers: ['longGap', 'premenstrual'] }, { time: at(3, 13), isBinge: true, triggers: ['longGap'], cravings: ['sweet'] }], sos, now);
  assert.deepEqual(s.topDistortions[0], { id: 'should', count: 2 });
  assert.deepEqual(s.topTriggers[0], { id: 'longGap', count: 2 });
  assert.deepEqual(s.topCravings[0], { id: 'sweet', count: 1 });
  assert.equal(s.sosCount, 2);
  assert.equal(s.hungryCount, 1);
  assert.equal(s.bingeCount, 2);
});

test('ignores records older than 7 days', () => {
  assert.equal(weeklySummary([], [{ time: new Date(2025, 11, 1).toISOString() }], now).sosCount, 0);
});

test('empty is safe', () => {
  const s = weeklySummary([], [], now);
  assert.deepEqual(s.wins, []);
  assert.equal(s.longGaps, 0);
});

test('wins from facts', () => {
  const meals = [{ time: at(3, 8) }, { time: at(3, 11) }, { time: at(3, 14) }, { time: at(3, 17) }, { time: at(3, 20) }];
  const s = weeklySummary(meals, [{ time: at(3, 15) }], now);
  assert.ok(s.wins.some(w => /食間4時間以内.*1日/.test(w)));
  assert.ok(s.wins.some(w => /立ち止まれた.*1回/.test(w)));
  assert.ok(s.wins.some(w => /記録した日.*1日/.test(w)));
});
