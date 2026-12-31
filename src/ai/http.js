// Anthropic / OpenAI互換 / Gemini に直接つなぐ（独立アプリ用）

export const DEFAULT_MODELS = { anthropic: 'claude-sonnet-5-5', openai: 'gpt-4o-mini', gemini: 'gemini-2.0-flash' };

async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return { data: btoa(s), type: blob.type || 'image/jpeg' };
}

export function aiError(message, code) {
  const e = new Error(message);
  e.code = code;
  return e;
}

async function post(f, url, headers, body, timeoutMs) {
  const ctl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; ctl.abort(); }, timeoutMs);
  try {
    const res = await f(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: ctl.signal });
    if (!res.ok) throw aiError('AI_HTTP_' + res.status, res.status === 429 ? 'rate_limited' : 'http_' + res.status);
    return await res.json();
  } catch (e) {
    if (timedOut) throw aiError('AI_TIMEOUT', 'timeout');
    throw e;
  } finally {
    clearTimeout(timer);
  }
}

export function httpAI({ provider, apiKey, model, baseUrl, timeoutMs = 45000, fetch: f = globalThis.fetch?.bind(globalThis) }) {
  const m = model || DEFAULT_MODELS[provider];
  async function complete({ system, messages, images = [] }) {
    const imgs = await Promise.all(images.map(toBase64));
    const lastUser = messages.length - 1;
    if (provider === 'anthropic') {
      const msgs = messages.map((x, i) => i === lastUser && imgs.length
        ? { role: x.role, content: [...imgs.map(im => ({ type: 'image', source: { type: 'base64', media_type: im.type, data: im.data } })), { type: 'text', text: x.content }] }
        : { role: x.role, content: x.content });
      const j = await post(f, 'https://api.anthropic.com/v1/messages', {
        'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true',
      }, { model: m, max_tokens: 1500, system, messages: msgs }, timeoutMs);
      return (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
    }
    if (provider === 'openai') {
      const msgs = [{ role: 'system', content: system }, ...messages.map((x, i) => i === lastUser && imgs.length
        ? { role: x.role, content: [{ type: 'text', text: x.content }, ...imgs.map(im => ({ type: 'image_url', image_url: { url: `data:${im.type};base64,${im.data}` } }))] }
        : { role: x.role, content: x.content })];
      const j = await post(f, (baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '') + '/chat/completions', { Authorization: 'Bearer ' + apiKey }, { model: m, messages: msgs }, timeoutMs);
      return j.choices?.[0]?.message?.content ?? '';
    }
    if (provider === 'gemini') {
      const contents = messages.map((x, i) => ({
        role: x.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: x.content }, ...(i === lastUser ? imgs.map(im => ({ inline_data: { mime_type: im.type, data: im.data } })) : [])],
      }));
      const j = await post(f, `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`, { 'x-goog-api-key': apiKey }, { systemInstruction: { parts: [{ text: system }] }, contents }, timeoutMs);
      return (j.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join('');
    }
    throw new Error('AI_UNKNOWN_PROVIDER');
  }
  return { name: provider, complete };
}
