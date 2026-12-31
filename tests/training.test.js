import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONCERNS, EXERCISES, buildMenu } from '../src/training.js';
import { knowledgeById } from '../src/knowledge.js';

test('every concern builds a menu with exercises, effects and known sources', () => {
  for (const c of CONCERNS) {
    const m = buildMenu({ concerns: [c.id] });
    assert.ok(m.items.length >= 2, c.id);
    for (const it of m.items) { assert.ok(it.name && it.how && it.dose, it.id); assert.ok(it.effect, it.id); }
    for (const k of m.sources) assert.ok(knowledgeById(k), k);
    assert.ok(m.effects.length >= 1);
  }
});

test('menu always carries the not-to-compensate note and source', () => {
  const m = buildMenu({ concerns: ['mood'] });
  assert.ok(m.sources.includes('compulsive-exercise'));
  assert.match(m.notes.join(''), /消す|帳消し/);
});

test('short menu respects minutes and dedupes', () => {
  const m = buildMenu({ concerns: ['posture', 'neck', 'back'], minutes: 5 });
  assert.ok(m.items.length <= 3);
  assert.equal(new Set(m.items.map(i => i.id)).size, m.items.length);
});

test('after binge: gentle only, no intense items', () => {
  const m = buildMenu({ concerns: ['strength'], afterBinge: true });
  assert.ok(m.items.every(i => i.intensity === 'gentle'));
  assert.match(m.notes.join(''), /過食/);
});

test('no concerns -> empty with hint; unknown ids ignored', () => {
  assert.equal(buildMenu({ concerns: [] }).items.length, 0);
  assert.equal(buildMenu({ concerns: ['nope'] }).items.length, 0);
  assert.ok(EXERCISES.length >= 10);
});
