// 実行環境の判定：Claude artifact の中か、独立アプリか

function withTimeout(p, ms) {
  return Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]).catch(() => null);
}

export async function detectEnv() {
  const c = globalThis.claude;
  if (!c?.use) return { inArtifact: false, sample: null, db: null, userId: null, dictation: null, webSearch: false };
  const [sample, db, user, dictation] = await Promise.all(['sample', 'db', 'user', 'dictation'].map(n => withTimeout(c.use(n), 10000)));
  let userId = null;
  if (user) userId = await withTimeout(user.id(), 10000);
  let webSearch = false;
  if (sample?.limits) webSearch = !!(await withTimeout(sample.limits(), 5000))?.webSearch;
  return { inArtifact: true, sample, db, userId, dictation, webSearch };
}

export async function resizeImage(file, maxSide = 1024) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.85));
}
