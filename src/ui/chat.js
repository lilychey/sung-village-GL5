// チャット形式の記録：文章・写真・声・バーコードで送ると、ミナが返事をしながら記録する
import { h, watchRisk, sourcesView, fmtTime, startOfToday, breakdownView } from './dom.js';
import { CRAVING_TYPES, BODY_SIGNS, cravingInsights, bodyInsights } from '../craving.js';
import { buildChatMessages, parseChatResult } from '../prompts.js';
import { lookupProduct } from '../barcode.js';
import { NUTRIENTS, isNutritionQuery, nutritionReport } from '../nutrition.js';
import { searchKnowledge } from '../knowledge.js';
import { newId } from '../store/index.js';
import { resizeImage } from '../env.js';
import { todayState } from './home.js';
import { createVoice, liveCameraPossible, openLiveCamera, decodeBarcode } from './devices.js';

const QUICK = [
  { label: '食べたものを送る', text: '' , photo: true },
  { label: '今日の栄養は？', text: '今日の栄養は？', send: true },
  { label: '質問する', question: true },
  { label: '過食しちゃった', text: '過食しちゃった。' },
  { label: 'お腹が張ってつらい', text: 'お腹が張ってつらい。' },
  { label: 'むくみが気になる', text: 'むくみが気になる。' },
];

const BODY_RE = [['bloating', /張|ぽんぽこ|膨満|ガス/], ['constipation', /便秘|出ない/], ['heavyStomach', /胃もたれ|胃が重/], ['faceSwelling', /顔.*むく|まぶた/], ['legSwelling', /足.*むく|脚.*むく|ふくらはぎ/]];
const localBody = text => BODY_RE.filter(([, re]) => re.test(text)).map(([id]) => id);

function productText(p) {
  const n = Object.entries(p.per100g || {}).map(([k, v]) => {
    const info = NUTRIENTS.find(x => x.key === k);
    return k === 'salt' ? `食塩相当量 ${v}g` : info ? `${info.label} ${v}${info.unit}` : null;
  }).filter(Boolean).join('、');
  return `${p.brand ? p.brand + ' ' : ''}${p.name}${n ? `（100gあたり ${n}）` : ''}`;
}

function mealSummary(m) {
  const tags = [
    m.isBinge ? '過食' : null,
    ...(m.cravings || []).map(id => CRAVING_TYPES.find(x => x.id === id)?.label),
    ...(m.body || []).map(id => BODY_SIGNS.find(x => x.id === id)?.label),
  ].filter(Boolean);
  return `${fmtTime(m.time)} ${m.text || '食事'}${tags.length ? '（' + tags.join('・') + '）' : ''}`;
}

export async function render(root, ctx) {
  const { store } = ctx;
  const env = ctx.env || {};
  let photo = null;
  let product = null;
  let questionMode = false;

  const banner = h('div', { hidden: true });
  const log = h('div', { class: 'talk', 'aria-live': 'polite' });
  const status = h('p', { class: 'status small muted', 'aria-live': 'polite' });
  const input = h('textarea', { id: 'chat-text', rows: 2, placeholder: '食べたもの・気持ち・体の感じを送ってね' });

  // 添付（写真・商品）
  const attach = h('div', { class: 'attach', hidden: true });
  function showAttach() {
    attach.replaceChildren();
    if (photo) {
      const img = h('img', { class: 'preview', alt: '送る写真' }); img.src = URL.createObjectURL(photo);
      attach.append(img, h('button', { type: 'button', class: 'btn small', onclick: () => { photo = null; showAttach(); } }, '写真をはずす'));
    }
    if (product) attach.append(h('p', { class: 'small' }, '商品：', productText(product)), h('button', { type: 'button', class: 'btn small', onclick: () => { product = null; showAttach(); } }, '商品をはずす'));
    attach.hidden = !photo && !product;
  }

  const file = h('input', { type: 'file', id: 'chat-photo', accept: 'image/*', capture: 'environment', class: 'visually-hidden' });
  file.addEventListener('change', async () => {
    const f = file.files?.[0]; file.value = '';
    if (!f) return;
    try { photo = await resizeImage(f); } catch { photo = f; }
    showAttach();
  });
  const cameraBtn = h('label', { for: 'chat-photo', class: 'btn tool', role: 'button' }, '📷 写真');

  const liveBtn = liveCameraPossible() ? h('button', { type: 'button', class: 'btn tool' }, '🎥 その場で撮る') : null;
  liveBtn?.addEventListener('click', async () => {
    const r = await openLiveCamera('photo');
    if (r?.unavailable) { liveBtn.remove(); status.textContent = 'ここでは画面内のカメラが使えません。「📷 写真」から撮ってね。'; return; }
    if (r) { photo = r; showAttach(); }
  });

  // バーコード：画面内カメラで読む。使えなければ写真から読む
  const barFile = h('input', { type: 'file', id: 'chat-barcode', accept: 'image/*', capture: 'environment', class: 'visually-hidden' });
  async function useCode(code) {
    if (!code) { status.textContent = 'バーコードを読み取れませんでした。近づけて、明るいところで撮ってね。'; return; }
    status.textContent = `${code} を調べています…`;
    const p = await lookupProduct(code, { fetch: env.inArtifact ? null : globalThis.fetch?.bind(globalThis), sample: env.sample, webSearch: env.webSearch });
    if (p) { product = { ...p, code }; status.textContent = '商品が見つかったよ。食べた量を書いて送ってね。'; showAttach(); input.focus(); }
    else status.textContent = '商品が見つかりませんでした。パッケージ裏の「栄養成分表示」を📷で撮って送ってね。';
  }
  barFile.addEventListener('change', async () => {
    const f = barFile.files?.[0]; barFile.value = '';
    if (!f) return;
    status.textContent = '読み取っています…';
    await useCode(await decodeBarcode(f));
  });
  const barBtn = h('button', { type: 'button', class: 'btn tool' }, '▥ バーコード');
  let liveBarcodeOk = liveCameraPossible();
  barBtn.addEventListener('click', async () => {
    if (liveBarcodeOk) {
      const r = await openLiveCamera('barcode');
      if (r?.unavailable) { liveBarcodeOk = false; barFile.click(); return; }
      if (r?.code) await useCode(r.code);
      return;
    }
    barFile.click();
  });

  // 音声入力
  const voice = createVoice(env);
  let listening = false, base = '';
  const micBtn = voice ? h('button', { type: 'button', class: 'btn tool', 'aria-pressed': 'false' }, '🎤 声で入力') : null;
  micBtn?.addEventListener('click', () => {
    if (listening) { voice.stop(); return; }
    base = input.value;
    voice.start({
      onPartial: t => { input.value = base + t; },
      onFinal: t => { base += t; input.value = base; },
      onState: (st, reason) => {
        const wasListening = listening;
        listening = st === 'listening';
        if (wasListening && !listening && isNutritionQuery(input.value)) form.requestSubmit();
        micBtn.setAttribute('aria-pressed', String(listening));
        micBtn.textContent = listening ? '■ 止める' : '🎤 声で入力';
        if (reason === 'not_granted') { micBtn.remove(); status.textContent = 'マイクが使えないので、キーボードのマイクを使ってね。'; }
      },
    }).catch(err => {
      if (err?.code === 'not_granted' || err?.message === 'not_granted') micBtn.remove();
      status.textContent = '声の入力が使えませんでした。キーボードのマイクを使ってね。';
    });
  });

  const send = h('button', { type: 'submit', class: 'btn primary' }, '送る');
  const qBtn = h('button', { type: 'button', class: 'btn tool', 'aria-pressed': 'false' }, '❓ 質問する');
  function setQuestion(on) {
    questionMode = on;
    qBtn.setAttribute('aria-pressed', String(on));
    qBtn.textContent = on ? '❓ 質問中（やめる）' : '❓ 質問する';
    input.placeholder = on ? 'わからないことを聞いてね（例：なんでお腹が張るの？）' : '食べたもの・気持ち・体の感じを送ってね';
    form.classList.toggle('asking', on);
  }
  qBtn.addEventListener('click', () => { setQuestion(!questionMode); input.focus(); });
  const quick = h('div', { class: 'chips' }, QUICK.map(q => h('button', {
    type: 'button', class: 'chip',
    onclick: () => {
      if (q.photo) file.click();
      else if (q.question) { setQuestion(true); input.focus(); }
      else if (q.send) { input.value = q.text; form.requestSubmit(); }
      else { input.value = (input.value ? input.value + '\n' : '') + q.text; input.focus(); }
    },
  }, q.label)));
  const form = h('form', { class: 'composer card' }, banner, attach, input,
    h('div', { class: 'tools' }, cameraBtn, file, liveBtn, barBtn, barFile, micBtn, qBtn), status, send);

  let history = [];
  const checkRisk = watchRisk(root, banner, () => history.map(m => m.text).join('\n'));

  function bubble(m, meal) {
    const kids = [h('p', {}, m.text || (m.hasPhoto ? '（写真）' : ''))];
    if (m.product) kids.push(h('p', { class: 'small muted' }, '商品：', m.product));
    if (m.kind === 'nutrition' && m.role === 'assistant') kids.push(h('a', { href: '#home', class: 'small' }, 'ホームでグラフを見る'));
    if (m.role === 'assistant') {
      if (m.suggestion) kids.push(h('p', { class: 'next-inline' }, '次のおすすめ：', m.suggestion));
      if (meal) kids.push(mealCard(meal));
      const s = sourcesView(m.sources); if (s) kids.push(s);
    } else if (!m.mealId && !ctx.ai && m.text && !m.kind) {
      const b = h('button', { type: 'button', class: 'btn small' }, '食事として記録する');
      b.addEventListener('click', async () => {
        const body = localBody(m.text);
        const meal = { ...blankMeal(m.time), text: m.text, body };
        await store.addMeal(meal);
        m.mealId = meal.id; await store.addChat(m);
        b.replaceWith(h('p', { class: 'small muted' }, '記録しました'));
      });
      kids.push(b);
    }
    return h('div', { class: 'msg ' + m.role }, h('span', { class: 'who small muted' }, m.role === 'user' ? 'わたし' : 'ミナ', ' ', fmtTime(m.time)), ...kids);
  }

  function mealCard(meal) {
    const sum = h('p', { class: 'small muted' }, '記録しました：', mealSummary(meal));
    const edit = h('details', { class: 'edit' }, h('summary', {}, '記録を直す'));
    const t = h('input', { type: 'text', value: meal.text, 'aria-label': '食べたもの' });
    const binge = h('input', { type: 'checkbox', checked: meal.isBinge });
    const save = h('button', { type: 'button', class: 'btn small' }, '直す');
    save.addEventListener('click', async () => {
      meal.text = t.value.trim(); meal.isBinge = binge.checked;
      await store.updateMeal(meal);
      sum.replaceChildren('記録しました：', mealSummary(meal)); edit.open = false;
    });
    edit.append(t, h('label', { class: 'check' }, binge, ' 過食だった'), save);
    return h('div', { class: 'meal-card' }, sum, breakdownView(meal, ctx.settings?.showCalories), edit);
  }

  async function redraw() {
    const since = startOfToday();
    history = await store.listChats(since);
    const meals = await store.listMeals(since);
    const byId = Object.fromEntries(meals.map(m => [m.id, m]));
    log.replaceChildren(...(history.length ? history.map(m => bubble(m, byId[m.mealId])) : [
      h('div', { class: 'msg assistant' }, h('span', { class: 'who small muted' }, 'ミナ'),
        h('p', {}, 'こんにちは、ミナです。食べたもの・気持ち・体の感じを、文章でも写真でも声でも送ってね。過食したときも、責めずに一緒に見ていくよ。')),
    ]));
    log.lastElementChild?.scrollIntoView?.({ block: 'end' });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text && !photo && !product) return;
    send.disabled = true;
    if (listening) voice.stop();
    const kind = isNutritionQuery(text) && !photo && !product ? 'nutrition' : questionMode ? 'question' : undefined;
    const userMsg = { id: newId(), time: new Date().toISOString(), role: 'user', text, hasPhoto: !!photo, product: product ? productText(product) : '', kind };
    const sentPhoto = photo;
    try { await store.addChat(userMsg); } catch { status.textContent = '保存できませんでした。もう一度送ってね。'; send.disabled = false; return; }
    input.value = ''; photo = null; product = null; showAttach();
    await redraw(); checkRisk();

    const ai = ctx.ai;
    let reply;
    const stamp = () => ({ id: newId(), time: new Date().toISOString(), role: 'assistant', kind });
    if (kind === 'nutrition') {
      const r = nutritionReport(await todayState(store), { showCalories: ctx.settings?.showCalories });
      reply = { ...stamp(), text: r.text, suggestion: r.suggestion, sources: ['dri'] };
    } else if (kind === 'question' && !ai) {
      const hits = searchKnowledge(text);
      reply = { ...stamp(),
        text: hits.length ? 'わかっていることをまとめるね。\n\n' + hits.map(k => `・${k.summary}（根拠：${k.evidence}）`).join('\n') + '\n\nくわしくは下の「根拠」から論文を見られるよ。'
          : 'ごめんね、その質問に答えられる根拠は、まだアプリに入っていないよ。AIにつながると、もっと幅広く答えられるよ。',
        sources: hits.map(k => k.id) };
    } else if (!ai) {
      const body = localBody(text);
      const notes = bodyInsights({ body, isBinge: /過食|食べ過ぎ|止まらな/.test(text) });
      reply = { id: newId(), time: new Date().toISOString(), role: 'assistant',
        text: notes.length ? notes.map(n => n.text).join('\n') : '受け取ったよ。AIにつながっていないので、食事なら下の「食事として記録する」を押してね。',
        sources: [...new Set(notes.flatMap(n => n.kb))] };
    } else {
      status.textContent = 'ミナが考えています…';
      try {
        const before = await todayState(store);
        const msgs = history.map(m => ({ role: m.role, content: [m.text, m.hasPhoto ? '（写真を送りました）' : '', m.product ? `商品情報: ${m.product}` : ''].filter(Boolean).join('\n') || '（写真）' }));
        while (msgs.length && msgs[0].role !== 'user') msgs.shift();
        const req = buildChatMessages({ coach: ctx.coach, history: msgs, today: before.total, hours: before.hours, statuses: before.statuses, traits: ctx.settings?.traits, showCalories: ctx.settings?.showCalories, question: kind === 'question' });
        const out = parseChatResult(await ai.complete({ ...req, images: sentPhoto ? [sentPhoto] : [] }));
        reply = { ...stamp(), text: out.reply, suggestion: out.suggestion, sources: out.sources };
        if (out.meal && kind !== 'question') {
          const m = out.meal;
          const extra = [
            ...(m.isBinge ? cravingInsights({ cravings: m.cravings, triggers: m.triggers, feeling: m.feeling, hours: before.hours, statuses: before.statuses, traits: ctx.settings?.traits || {} }) : []),
            ...bodyInsights({ body: m.body, isBinge: m.isBinge, triggers: m.triggers }),
          ];
          const meal = { ...blankMeal(m.time), ...m, feedback: out.reply, suggestion: out.suggestion, sources: [...new Set([...out.sources, ...extra.flatMap(x => x.kb)])] };
          await store.addMeal(meal);
          reply.mealId = meal.id; reply.sources = meal.sources;
          userMsg.mealId = meal.id; await store.addChat(userMsg);
        }
        status.textContent = '';
      } catch (err) {
        status.textContent = err?.code === 'rate_limited' ? 'AIが混み合っています。少し時間をおいてね。' : err?.code === 'timeout' ? 'AIの返事が来ませんでした。もう一度送ってね。' : 'AIにつながりませんでした。メッセージは保存してあります。';
      }
    }
    if (reply) await store.addChat(reply);
    await redraw(); checkRisk();
    send.disabled = false;
  });

  root.replaceChildren(
    h('div', { class: 'row-between' }, h('h1', {}, 'ミナと記録'), h('a', { href: '#meal', class: 'small' }, 'フォームで記録')),
    log, quick, form);
  await redraw();
  checkRisk();
}

function blankMeal(time) {
  return { id: newId(), time: time || new Date().toISOString(), text: '', mood: 0, thought: '', isBinge: false, cravings: [], feeling: [], feelingText: '', triggers: [], body: [], nutrients: null, feedback: '', suggestion: '', sources: [] };
}
