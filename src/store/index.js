// 実行環境に合わせて保存先を選ぶ
import { createLocalStore } from './local.js';
import { createArtifactStore } from './artifactdb.js';
export { newId, DEFAULT_SETTINGS } from './common.js';

export function createStore(env) {
  if (env?.db && env?.userId) return createArtifactStore(env.db, env.userId);
  let storage = null;
  try { storage = globalThis.localStorage ?? null; } catch { storage = null; }
  return createLocalStore(storage);
}
