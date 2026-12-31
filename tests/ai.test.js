import { test } from 'node:test';
import assert from 'node:assert/strict';
import { httpAI } from '../src/ai/http.js';
import { createAI } from '../src/ai/index.js';

function mockFetch(body, status = 200) {
  const calls = [];
  const f = async (url, init) => { calls.push({ url, init }); return { ok: status < 300, status, json: async () => body }; };
  f.calls = calls;
  return f;
}
const req = { system: 'SYS', messages: [{ role: 'user', content: 'hi' }] };

test('anthropic', async () => {
  const f = mockFetch({ content: [{ type: 'text', text: 'A' }] });
  const ai = httpAI({ provider: 'anthropic', apiKey: 'k', fetch: f });
  assert.equal(await ai.complete(req), 'A');
  const { url, init } = f.calls[0];
  assert.equal(url, 'https://api.anthropic.com/v1/messages');
  assert.equal(init.headers['x-api-key'], 'k');
  assert.equal(init.headers['anthropic-version'], '2023-06-01');
  assert.equal(init.headers['anthropic-dangerous-direct-browser-access'], 'true');
  const b = JSON.parse(init.body);
  assert.equal(b.system, 'SYS');
  assert.equal(b.model, 'claude-sonnet-5-5');
});

test('openai', async () => {
  const f = mockFetch({ choices: [{ message: { content: 'O' } }] });
  const ai = httpAI({ provider: 'openai', apiKey: 'k', fetch: f });
  assert.equal(await ai.complete(req), 'O');
  assert.equal(f.calls[0].url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(f.calls[0].init.headers.Authorization, 'Bearer k');
  assert.equal(JSON.parse(f.calls[0].init.body).messages[0].role, 'system');
});

test('gemini', async () => {
  const f = mockFetch({ candidates: [{ content: { parts: [{ text: 'G' }] } }] });
  const ai = httpAI({ provider: 'gemini', apiKey: 'k', fetch: f });
  assert.equal(await ai.complete(req), 'G');
  assert.match(f.calls[0].url, /generativelanguage\.googleapis\.com\/v1beta\/models\/.+:generateContent/);
  assert.equal(f.calls[0].init.headers['x-goog-api-key'], 'k');
  assert.equal(JSON.parse(f.calls[0].init.body).contents[0].role, 'user');
});

test('http error', async () => {
  const ai = httpAI({ provider: 'openai', apiKey: 'k', fetch: mockFetch({}, 500) });
  await assert.rejects(ai.complete(req), /AI_HTTP_500/);
});

test('createAI selection', () => {
  assert.equal(createAI({ provider: 'auto' }, { sample: null }, ''), null);
  assert.equal(createAI({ provider: 'openai' }, {}, 'k').name, 'openai');
  assert.equal(createAI({ provider: 'openai' }, {}, ''), null);
  assert.equal(createAI({ provider: 'auto' }, { sample: async () => ({ text: 'x' }) }, '').name, 'claude-artifact');
});
