// 入力の道具：音声入力・画面内カメラ・バーコード読み取り
import { h } from './dom.js';

// ---- 音声入力 ----
// Claude の中は dictation、独立アプリは Web Speech API。どちらもなければ null（ボタンを出さない）
export function createVoice(env) {
  const d = env?.dictation;
  if (d) {
    let off = [];
    return {
      async start({ onPartial, onFinal, onState }) {
        off.forEach(f => f?.()); off = [];
        off.push(d.onPartial?.(({ text }) => onPartial(text)), d.onFinal?.(({ text }) => onFinal(text)), d.onState?.(({ state, reason }) => onState(state, reason)));
        await d.start(); // クリックから直接呼ぶ
      },
      stop: () => d.stop(),
    };
  }
  const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
  if (!SR || env?.inArtifact) return null;
  let rec = null;
  return {
    async start({ onPartial, onFinal, onState }) {
      rec = new SR();
      rec.lang = 'ja-JP'; rec.interimResults = true; rec.continuous = true;
      rec.onresult = e => {
        let partial = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const t = e.results[i][0].transcript;
          if (e.results[i].isFinal) onFinal(t); else partial += t;
        }
        onPartial(partial);
      };
      rec.onstart = () => onState('listening');
      rec.onend = () => onState('idle', 'stopped');
      rec.onerror = ev => onState('idle', ev.error);
      rec.start();
    },
    async stop() { rec?.stop(); },
  };
}

// ---- 画面内カメラ ----
export const liveCameraPossible = () => !!navigator.mediaDevices?.getUserMedia;

// 全画面のカメラを開く。mode='photo' は撮った写真(Blob)、mode='barcode' は読み取った番号を返す。
// 使えないときは { unavailable: true }、やめたときは null。
export async function openLiveCamera(mode = 'photo') {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch (err) {
    return { unavailable: true, reason: err?.name || 'error' };
  }
  const video = h('video', { autoplay: true, playsinline: true, muted: true, class: 'cam-video' });
  video.srcObject = stream;
  const hint = h('p', { class: 'cam-hint', 'aria-live': 'polite' }, mode === 'barcode' ? 'バーコードを枠の中に写してね' : '食べるものを写してね');
  const shutter = h('button', { type: 'button', class: 'btn primary cam-shutter' }, mode === 'barcode' ? '写真から読む' : '撮る');
  const cancel = h('button', { type: 'button', class: 'btn cam-cancel' }, 'やめる');
  const overlay = h('div', { class: 'cam', role: 'dialog', 'aria-label': 'カメラ' },
    h('p', { class: 'cam-live' }, '● カメラ使用中'), video, mode === 'barcode' ? h('div', { class: 'cam-frame' }) : null, hint,
    h('div', { class: 'cam-actions' }, cancel, shutter));
  document.body.append(overlay);
  await video.play().catch(() => {});

  let done = false, timer = null;
  const stopAll = () => { done = true; clearTimeout(timer); stream.getTracks().forEach(t => t.stop()); overlay.remove(); };
  const grab = () => {
    const cv = document.createElement('canvas');
    const k = Math.min(1, 1024 / Math.max(video.videoWidth || 1, video.videoHeight || 1));
    cv.width = Math.round((video.videoWidth || 640) * k); cv.height = Math.round((video.videoHeight || 480) * k);
    cv.getContext('2d').drawImage(video, 0, 0, cv.width, cv.height);
    return cv;
  };

  return new Promise(resolve => {
    cancel.addEventListener('click', () => { stopAll(); resolve(null); });
    if (mode === 'photo') {
      shutter.addEventListener('click', () => { const cv = grab(); stopAll(); cv.toBlob(b => resolve(b), 'image/jpeg', 0.85); });
      return;
    }
    shutter.addEventListener('click', async () => {
      const code = await decodeBarcode(grab());
      if (code) { stopAll(); resolve({ code }); } else hint.textContent = '読み取れませんでした。少し離して、明るいところで試してね';
    });
    const loop = async () => {
      if (done) return;
      const code = await decodeBarcode(grab()).catch(() => null);
      if (code && !done) { stopAll(); resolve({ code }); return; }
      timer = setTimeout(loop, 400);
    };
    loop();
  });
}

// ---- バーコードの読み取り ----
const FORMATS = ['ean_13', 'ean_8', 'upc_a', 'upc_e'];
let zxingPromise = null;
function loadZxing() {
  if (globalThis.ZXing) return Promise.resolve(globalThis.ZXing);
  zxingPromise ||= new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = new URL('../../vendor/zxing.min.js', import.meta.url).href;
    s.onload = () => res(globalThis.ZXing); s.onerror = () => { zxingPromise = null; rej(new Error('zxing')); };
    document.head.append(s);
  });
  return zxingPromise;
}

async function toCanvas(src) {
  if (src instanceof HTMLCanvasElement) return src;
  const bmp = await createImageBitmap(src);
  const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv;
}

// canvas か画像 Blob から番号を読む。読めなければ null
export async function decodeBarcode(src) {
  const cv = await toCanvas(src);
  if ('BarcodeDetector' in globalThis) {
    try {
      const det = new globalThis.BarcodeDetector({ formats: FORMATS });
      const found = await det.detect(cv);
      if (found[0]?.rawValue) return found[0].rawValue;
    } catch { /* ZXing で試す */ }
  }
  try {
    const Z = await loadZxing();
    const data = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height);
    const lum = new Z.RGBLuminanceSource(rgbaToGray(data), cv.width, cv.height);
    const bmp = new Z.BinaryBitmap(new Z.HybridBinarizer(lum));
    const hints = new Map([[Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E]], [Z.DecodeHintType.TRY_HARDER, true]]);
    const reader = new Z.MultiFormatReader();
    return reader.decode(bmp, hints).getText();
  } catch { return null; }
}

function rgbaToGray({ data, width, height }) {
  const out = new Uint8ClampedArray(width * height);
  for (let i = 0, j = 0; i < data.length; i += 4, j++) out[j] = (data[i] * 306 + data[i + 1] * 601 + data[i + 2] * 117) >> 10;
  return out;
}
