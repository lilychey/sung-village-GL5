// 設定と実行環境から、使う AI を選ぶ（使えなければ null）
import { artifactAI } from './artifact.js';
import { httpAI } from './http.js';

export function createAI(settings, env, apiKey) {
  const p = settings?.provider || 'auto';
  if (p === 'auto') return env?.sample ? artifactAI(env.sample) : null;
  if (['anthropic', 'openai', 'gemini'].includes(p) && apiKey) {
    return httpAI({ provider: p, apiKey, model: settings.model, baseUrl: settings.baseUrl });
  }
  return null;
}
