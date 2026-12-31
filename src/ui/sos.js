// そわそわSOS：体の確認 → 状況・考え・気持ち → 考えのくせ → 別の見方 → その場でできること → 振り返り
import { h, chips, watchRisk, fmtHours, NOT_TREATMENT } from './dom.js';
import { hungerCheck } from '../timing.js';
import { DISTORTIONS } from '../distortions.js';
import { FEELINGS } from '../craving.js';
import { buildSosMessages } from '../prompts.js';
import { newId } from '../store/index.js';
import { todayState } from './home.js';

const STEPS = ['体の確認', '今の状態', '考えのくせ', '別の見方', 'できること', '振り返り'];

export async function render(root, ctx) {
  const { store, coach, settings, go } = ctx;
  let st;
  try { st = await todayState(store); } catch { st = { hours: null }; }
  const s = {
    id: newId(), time: new Date().toISOString(), hours: st.hours, likelyHungry: false,
    situation: '', thought: '', feeling: '', feelingIds: [], distortionIds: [], reframe: '', chat: [], action: '', after: '', ateAnyway: null,
  };
  let step = 0;
  const banner = h('div', { hidden: true });
  const body = h('div', { class: 'sos-body' });
  const progress = h('p', { class: 'step-count' });
  const wrap = h('div', { class: 'sos' }, banner, progress, body, h('p', { class: 'muted small center' }, NOT_TREATMENT));
  const recheck = watchRisk(wrap, banner, () => [s.situation, s.thought, s.feeling, s.reframe, s.after, ...s.chat.map(m => m.content)].join('\n'));
  root.replaceChildren(h('h1', {}, 'そわそわSOS'), wrap);

  const nav = (canBack = true, nextLabel = '次へ', onNext = () => show(step + 1)) =>
    h('div', { class: 'nav' },
      canBack && step > 0 ? h('button', { type: 'button', class: 'btn ghost', onclick: () => show(step - 1) }, 'もどる') : null,
      h('button', { type: 'button', class: 'btn primary', onclick: onNext }, nextLabel));

  const area = (id, label, key, ph) => {
    const t = h('textarea', { id, rows: 3, placeholder: ph, value: s[key] });
    t.addEventListener('input', () => { s[key] = t.value; });
    return [h('label', { for: id }, label), t];
  };

  function show(n) {
    step = n;
    progress.textContent = `${n + 1} / ${STEPS.length}　${STEPS[n]}`;
    body.replaceChildren(...views[n]());
    recheck();
    body.querySelector('button, textarea')?.focus({ preventScroll: true });
  }

  const views = [
    () => {
      const result = h('div', { 'aria-live': 'polite' });
      const answer = had => {
        const r = hungerCheck({ hours: st.hours, hadStaple: had });
        s.likelyHungry = r.likelyHungry;
        result.replaceChildren(
          h('div', { class: 'coach' }, h('strong', {}, 'ミナ'), h('p', {}, r.message)),
          r.likelyHungry
            ? h('div', { class: 'nav' },
                h('button', { type: 'button', class: 'btn primary', onclick: async () => { s.ateAnyway = true; s.after = '空腹だったので食べた'; await store.addSos(s); body.replaceChildren(h('div', { class: 'coach' }, h('strong', {}, 'ミナ'), h('p', {}, 'いってらっしゃい。ご飯もの＋たんぱく質で。食べたら記録しておこうね。')), h('button', { type: 'button', class: 'btn', onclick: () => go('meal') }, '記録へ')); } }, '食べてくる'),
                h('button', { type: 'button', class: 'btn ghost', onclick: () => show(1) }, 'もう少し話す'))
            : nav(false));
      };
      return [
        h('p', {}, '最後に食べてから：', h('strong', {}, fmtHours(st.hours))),
        h('p', {}, '最後の食事に、ご飯もの（ご飯・パン・麺・いも）はあった？'),
        h('div', { class: 'nav' },
          h('button', { type: 'button', class: 'btn', onclick: () => answer(true) }, 'あった'),
          h('button', { type: 'button', class: 'btn', onclick: () => answer(false) }, 'なかった・わからない')),
        result,
      ];
    },
    () => [
      ...area('sos-situation', 'いま、どんな状況？', 'situation', '例：友だちと別れて家に帰ってきた'),
      ...area('sos-thought', '頭の中で、なんて言ってる？', 'thought', '例：もう今日は全部ダメ'),
      h('p', { class: 'label' }, 'どんな気持ち？'),
      chips(FEELINGS, s.feelingIds, v => { s.feelingIds = v; }, '気持ち'),
      ...area('sos-feeling', 'ほかの気持ち', 'feeling', '自由に'),
      nav(),
    ],
    () => [
      h('p', {}, '当てはまりそうな「考えのくせ」はある？（いくつでも）'),
      h('div', { class: 'cards' }, DISTORTIONS.map(d => {
        const b = h('button', { type: 'button', class: 'dcard', 'aria-pressed': String(s.distortionIds.includes(d.id)) },
          h('strong', {}, d.name), h('span', {}, d.example));
        b.addEventListener('click', () => {
          const on = !s.distortionIds.includes(d.id);
          s.distortionIds = on ? [...s.distortionIds, d.id] : s.distortionIds.filter(x => x !== d.id);
          b.setAttribute('aria-pressed', String(on));
        });
        return b;
      })),
      nav(),
    ],
    () => {
      const picked = DISTORTIONS.filter(d => s.distortionIds.includes(d.id));
      const qs = (picked.length ? picked : DISTORTIONS.slice(0, 2)).map(d => h('li', {}, d.question));
      const parts = [h('p', {}, '少し離れて、自分に聞いてみよう。'), h('ul', { class: 'questions' }, qs)];
      if (ctx.ai) {
        const log = h('div', { class: 'chat', 'aria-live': 'polite' }, s.chat.map(m => h('p', { class: m.role }, m.content)));
        const input = h('textarea', { id: 'sos-chat', rows: 2, placeholder: 'ミナに話す' });
        const send = h('button', { type: 'button', class: 'btn' }, '送る');
        send.addEventListener('click', async () => {
          const v = input.value.trim();
          if (!v) return;
          if (!s.chat.length) s.chat.push({ role: 'user', content: `状況：${s.situation}\n頭の中の声：${s.thought}\n気持ち：${[FEELINGS.filter(f => s.feelingIds.includes(f.id)).map(f => f.label).join('、'), s.feeling].filter(Boolean).join('、')}\n\n${v}` });
          else s.chat.push({ role: 'user', content: v });
          log.append(h('p', { class: 'user' }, v));
          input.value = '';
          send.disabled = true;
          const wait = h('p', { class: 'assistant muted' }, 'ミナが考えています…');
          log.append(wait);
          try {
            const req = buildSosMessages({ coach, history: s.chat, context: { hours: s.hours, distortionIds: s.distortionIds }, traits: settings.traits });
            const text = await ctx.ai.complete(req);
            s.chat.push({ role: 'assistant', content: text });
            wait.textContent = text;
            wait.className = 'assistant';
            recheck();
          } catch {
            s.chat.pop();
            wait.textContent = 'いまAIにつながりません。下の欄に、自分の言葉で書いてみよう。';
          }
          send.disabled = false;
        });
        parts.push(log, h('label', { for: 'sos-chat' }, 'ミナと話す'), input, send);
      }
      parts.push(...area('sos-reframe', '別の見方を書くなら？', 'reframe', '例：少し多く食べても、次の食事で整えればいい'), nav());
      return parts;
    },
    () => {
      const timer = h('p', { class: 'timer', 'aria-live': 'polite' });
      let iv = null;
      const run = (label, phases, rounds) => {
        clearInterval(iv);
        s.action = label;
        let r = 0, p = 0, left = phases[0][1];
        timer.textContent = `${phases[0][0]} ${left}`;
        iv = setInterval(() => {
          if (!body.isConnected) return clearInterval(iv);
          left--;
          if (left <= 0) {
            p++;
            if (p >= phases.length) { p = 0; r++; }
            if (r >= rounds) { clearInterval(iv); timer.textContent = 'おつかれさま。少し落ち着いた？'; return; }
            left = phases[p][1];
          }
          timer.textContent = `${phases[p][0]} ${left}`;
        }, 1000);
      };
      return [
        h('p', {}, 'その場でできることを1つ選ぼう。'),
        h('div', { class: 'nav wrap' },
          h('button', { type: 'button', class: 'btn', onclick: () => run('4-7-8呼吸', [['吸って', 4], ['止めて', 7], ['ゆっくり吐いて', 8]], 4) }, '4-7-8呼吸（約1分）'),
          h('button', { type: 'button', class: 'btn', onclick: () => run('15分待つ', [['15分待ってみよう。あと（秒）', 900]], 1) }, '15分待つ'),
          h('button', { type: 'button', class: 'btn', onclick: () => { s.action = '場所を変える'; timer.textContent = '台所から離れて、別の部屋か外へ。'; } }, '場所を変える'),
          h('button', { type: 'button', class: 'btn', onclick: () => { s.action = '温かい飲み物'; timer.textContent = '白湯やハーブティーを、ゆっくり。'; } }, '温かい飲み物')),
        timer,
        nav(),
      ];
    },
    () => {
      const choices = [['食べた', true], ['食べていない', false], ['まだわからない', null]];
      return [
        ...area('sos-after', '今の気持ちは？', 'after', 'ひとことでOK'),
        h('p', { class: 'label' }, 'このあと'),
        h('div', { class: 'nav wrap' }, choices.map(([label, v]) => {
          const b = h('button', { type: 'button', class: 'btn', 'aria-pressed': String(s.ateAnyway === v) }, label);
          b.addEventListener('click', () => { s.ateAnyway = v; b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
          return b;
        })),
        nav(true, '終わる', async () => {
          s.feeling = [FEELINGS.filter(f => s.feelingIds.includes(f.id)).map(f => f.label).join('、'), s.feeling].filter(Boolean).join('、');
          const { feelingIds, ...rec } = s;
          await store.addSos(rec);
          body.replaceChildren(
            h('div', { class: 'coach' }, h('strong', {}, 'ミナ'), h('p', {}, '立ち止まれたこと自体が前進です。食べても食べなくても、それは失敗じゃないよ。')),
            h('button', { type: 'button', class: 'btn primary', onclick: () => go('home') }, 'ホームへ'));
          progress.textContent = '';
        }),
      ];
    },
  ];
  show(0);
}
