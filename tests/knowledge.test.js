import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KNOWLEDGE, knowledgeById, sourceUrl, EVIDENCE_ORDER } from '../src/knowledge.js';
import { cravingInsights, CRAVING_TYPES, FEELINGS, TRIGGERS } from '../src/craving.js';
import { parseMealResult, buildMealMessages } from '../src/prompts.js';
import { DEFAULT_SETTINGS } from '../src/store/common.js';

const coach = readFileSync(new URL('../coach.md', import.meta.url), 'utf8');
const ids = r => r.flatMap(x => x.kb);

test('every knowledge entry is sourced and listed in coach.md', () => {
  assert.ok(KNOWLEDGE.length >= 15);
  for (const k of KNOWLEDGE) {
    assert.ok(k.sources.length >= 1, k.id);
    assert.ok(EVIDENCE_ORDER.includes(k.evidence), k.id);
    assert.ok(coach.includes(k.id), 'coach.md missing ' + k.id);
    for (const s of k.sources) assert.match(sourceUrl(s), /^https:\/\//);
  }
  assert.equal(knowledgeById('nope'), null);
});

test('cravingInsights', () => {
  assert.ok(ids(cravingInsights({ cravings: ['sweet'], hours: 4, statuses: { carbs: 'low' } })).includes('regular-eating'));
  assert.ok(ids(cravingInsights({ cravings: ['sweet'], triggers: ['premenstrual'] })).includes('menstrual'));
  assert.ok(ids(cravingInsights({ traits: { asd: true } })).includes('autism-interoception'));
  assert.ok(ids(cravingInsights({ traits: { adhd: true } })).includes('adhd-binge'));
  assert.ok(ids(cravingInsights({ feeling: ['anxious'] })).includes('negative-affect'));
  assert.deepEqual(cravingInsights({}), []);
  for (const k of ids(cravingInsights({ cravings: CRAVING_TYPES.map(c => c.id), triggers: TRIGGERS.map(t => t.id), feeling: FEELINGS.map(f => f.id), hours: 5, statuses: { carbs: 'low', protein: 'low', magnesium: 'low' }, traits: { adhd: true, asd: true } })))
    assert.ok(knowledgeById(k), 'unknown kb ' + k);
});

test('parseMealResult keeps only known sources', () => {
  const r = parseMealResult('{"nutrients":{},"feedback":"f","suggestion":"s","sources":["regular-eating","made-up"]}');
  assert.deepEqual(r.sources, ['regular-eating']);
  assert.deepEqual(parseMealResult('text').sources, []);
});

test('meal prompt carries knowledge, insights, traits', () => {
  const m = buildMealMessages({ coach: 'C', meal: { time: 't', text: 'x', isBinge: true, cravings: ['sweet'] }, today: {}, showCalories: false, traits: { asd: true }, insights: [{ text: 'INSIGHT', kb: ['menstrual'] }] });
  assert.match(m.system, /regular-eating/);
  assert.match(m.system, /"sources"/);
  assert.match(m.system, /ASD/);
  assert.match(m.messages[0].content, /INSIGHT/);
});

test('default traits', () => {
  assert.deepEqual(DEFAULT_SETTINGS.traits, { adhd: false, asd: false });
});

import { BODY_SIGNS, bodyInsights } from '../src/craving.js';
test('bodyInsights maps signs to body knowledge', () => {
  const ids = bodyInsights({ body: ['bloating'] }).flatMap(x => x.kb);
  assert.ok(ids.includes('bloating-basics'));
  assert.ok(bodyInsights({ body: ['legSwelling'] }).flatMap(x => x.kb).includes('leg-swelling'));
  assert.ok(bodyInsights({ body: ['faceSwelling'], triggers: ['shortSleep'] }).flatMap(x => x.kb).includes('face-sleep'));
  assert.ok(bodyInsights({ body: ['bloating'], isBinge: true }).flatMap(x => x.kb).includes('after-binge-stomach'));
  assert.deepEqual(bodyInsights({}), []);
  for (const k of bodyInsights({ body: BODY_SIGNS.map(b => b.id), isBinge: true, triggers: ['premenstrual', 'shortSleep'] }).flatMap(x => x.kb)) assert.ok(knowledgeById(k), k);
});
