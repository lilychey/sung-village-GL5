// 起動とタブ切り替え
import { detectEnv } from '../env.js';
import { createStore } from '../store/index.js';
import { createAI } from '../ai/index.js';
import { readApiKey } from './settings.js';
import * as home from './home.js';
import * as meal from './meal.js';
import * as chat from './chat.js';
import * as move from './move.js';
import * as calendar from './calendar.js';
import * as sos from './sos.js';
import * as review from './review.js';
import * as settingsView from './settings.js';

const VIEWS = { home, chat, meal, sos, move, review, calendar, settings: settingsView };
const FALLBACK_COACH = 'あなたは「ミナ」。過食に悩む人の食事と気持ちに寄り添うコーチです。責めず、できたことを褒め、食間を空けない・主食をしっかり・補食を大事にする方針で、短く温かく話してください。治療の代わりではありません。';

const main = document.getElementById('main');
const ctx = { env: { inArtifact: false, sample: null, db: null, userId: null }, coach: FALLBACK_COACH };
ctx.store = createStore(ctx.env);

async function loadCoach() {
  try {
    const r = await fetch(new URL('../../coach.md', import.meta.url));
    if (r.ok) ctx.coach = await r.text();
  } catch { /* 既定の文を使う */ }
}

async function applySettings(s) {
  ctx.settings = s;
  ctx.ai = createAI(s, ctx.env, readApiKey());
  document.documentElement.dataset.adhd = s.traits?.adhd ? '1' : '';
  document.documentElement.dataset.asd = s.traits?.asd ? '1' : '';
}
ctx.onSettings = applySettings;

let renderSeq = 0;
async function route() {
  const name = (location.hash.slice(1) || 'home');
  const view = VIEWS[name] ? name : 'home';
  const tab = view === 'calendar' ? 'review' : view === 'meal' ? 'chat' : view;
  document.querySelectorAll('nav.tabs a').forEach(a => a.setAttribute('aria-current', a.dataset.view === tab ? 'page' : 'false'));
  const seq = ++renderSeq;
  const box = document.createElement('div');
  try {
    await VIEWS[view].render(box, ctx);
  } catch (err) {
    console.error(err);
    box.textContent = '表示できませんでした。もう一度開いてください。';
  }
  if (seq === renderSeq) { main.replaceChildren(box); main.scrollTop = 0; window.scrollTo(0, 0); }
}
ctx.go = name => { if (location.hash === '#' + name) route(); else location.hash = name; };

async function boot() {
  await Promise.all([loadCoach(), ctx.store.getSettings().then(applySettings)]);
  addEventListener('hashchange', route);
  await route();

  const env = await detectEnv();
  if (env.inArtifact) {
    ctx.env = env;
    if (env.db && env.userId) {
      const cloud = createStore(env);
      try {
        await applySettings(await cloud.getSettings());
        ctx.store = cloud;
      } catch (err) {
        console.error(err);
        document.getElementById('env-note').textContent = 'クラウドに保存できないため、この端末に保存しています';
      }
    }
    await applySettings(await ctx.store.getSettings());
    document.getElementById('env-note').textContent = env.sample ? '' : 'AIにつながっていません（記録とSOSは使えます）';
    await route(); // 保存先とAIが変わったので描き直す
  } else if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}
boot();
