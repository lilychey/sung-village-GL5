// ホーム：そわそわボタン、最後の食事からの時間、今日の栄養、次のおすすめ
import { h, fmtHours, startOfToday, NOT_TREATMENT } from './dom.js';
import { NUTRIENTS, STATUS_LABEL, sumNutrients, dayFraction, statusFor, localSuggestion, estimatedKeys, contributions, fmtAmount, foodList } from '../nutrition.js';
import { fmtTime, mealTimeline } from './dom.js';
import { hoursSince } from '../timing.js';

export async function todayState(store) {
  const meals = await store.listMeals(startOfToday());
  const all = meals.length ? meals : await store.listMeals(new Date(Date.now() - 2 * 86400000).toISOString());
  const last = all.at(-1) || null;
  const total = sumNutrients(meals);
  const f = dayFraction(new Date());
  const statuses = {};
  const known = estimatedKeys(meals);
  // 推定できていない栄養素は「わからない」扱いにして、足りない判定をしない
  for (const n of NUTRIENTS) statuses[n.key] = known.has(n.key) ? statusFor(total[n.key], n.target, f) : 'unknown';
  return { meals, last, total, statuses, known, hours: hoursSince(last?.time, new Date()) };
}

export async function render(root, ctx) {
  const { store, settings, go } = ctx;
  const st = await todayState(store);
  const next = st.last ? new Date(new Date(st.last.time).getTime() + 3.5 * 3600000) : null;
  const due = st.hours == null || st.hours >= 3.5;
  const adhd = settings.traits?.adhd;

  const from = h('div', { class: 'from-panel', 'aria-live': 'polite', hidden: true });
  let openKey = null;
  function showFrom(n, row) {
    root.querySelectorAll('.bar-row[aria-expanded=true]').forEach(r => r.setAttribute('aria-expanded', 'false'));
    if (openKey === n.key) { openKey = null; from.hidden = true; return; }
    openKey = n.key;
    row.setAttribute('aria-expanded', 'true');
    const list = contributions(st.meals, n.key);
    const unit = n.unit === 'kcal' ? 'kcal' : n.unit;
    from.replaceChildren(
      h('h3', {}, `${n.label}をとった食べもの（今日）`),
      list.length ? h('ol', {}, list.map(c => h('li', {}, c.name, c.amount ? `（${c.amount}）` : '', '　', h('strong', {}, `${fmtAmount(c.value)}${unit}`), h('span', { class: 'muted small' }, `　${fmtTime(c.time)}${c.whole ? '・1食分' : ''}`))))
        : h('p', { class: 'small' }, st.known.has(n.key) ? `今日はまだ${n.label}をとれていないみたい。${n.tip ? 'おすすめ：' + n.tip : ''}` : `${n.label}はまだ推定できていません。`));
    from.hidden = false;
    row.after(from);
  }
  const bars = NUTRIENTS.filter(n => !n.caloric || settings.showCalories).map(n => {
    const s = st.statuses[n.key];
    const pct = Math.min(100, Math.round(((st.total[n.key] || 0) / (n.target * dayFraction(new Date()))) * 100));
    const row = h('div', { class: 'bar-row tap', role: 'button', tabindex: '0', 'aria-expanded': 'false', 'aria-label': `${n.label}をとった食べものを見る` },
      h('span', { class: 'bar-label' }, n.label),
      h('span', { class: 'bar' }, h('span', { class: 'fill st-' + s, style: `width:${n.caloric ? Math.min(100, pct) : pct}%` })),
      h('span', { class: 'bar-status st-' + (s === 'unknown' ? 'none' : s) }, s === 'unknown' ? (st.meals.length ? 'まだ不明' : 'これから') : n.caloric ? `${Math.round(st.total.kcal)}kcal` : STATUS_LABEL[s]));
    row.addEventListener('click', () => showFrom(n, row));
    row.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showFrom(n, row); } });
    return row;
  });

  const latestSuggestion = [...st.meals].reverse().find(m => m.suggestion)?.suggestion;

  root.replaceChildren(
    h('button', { class: 'sos-big', type: 'button', onclick: () => go('sos') },
      h('span', { class: 'sos-title' }, 'そわそわしてる'),
      h('span', { class: 'sos-sub' }, 'タップして、いっしょに立ち止まろう')),
    h('section', { class: 'card' + (due ? ' due' : '') },
      h('h2', {}, '最後に食べてから'),
      st.hours == null ? h('p', { class: 'big-time sm' }, 'まだ記録がありません') : h('p', { class: adhd ? 'big-time xl' : 'big-time' }, fmtHours(st.hours)),
      due ? h('p', { class: 'accent' }, '補食のタイミングです。おにぎりなど、ご飯ものを。')
        : h('p', {}, '次の補食の目安：', h('strong', {}, `${next.getHours()}:${String(next.getMinutes()).padStart(2, '0')}`)),
      h('button', { type: 'button', class: 'btn', onclick: () => go('chat') }, '食べたものを記録する')),
    st.meals.length ? h('section', { class: 'card' },
      h('h2', {}, '今日食べたもの'),
      mealTimeline(st.meals, settings.showCalories),
      foodList(st.meals).length ? h('p', { class: 'muted small' }, '食べものを押すと、その1品でとれた栄養が1つずつ見られます。') : null) : null,
    h('section', { class: 'card' },
      h('h2', {}, '今日の栄養（ここまで）'),
      h('p', { class: 'muted small' }, '時刻に合わせた目安と比べています。AIの推定なので、だいたいの目安です。栄養を押すと、何からとったかが見られます。'),
      !st.meals.length ? h('p', { class: 'small' }, '今日の記録はまだありません。食べたものを記録すると、ここに足りているものが出ます。')
        : !st.known.size ? h('p', { class: 'small' }, '記録はできています。栄養の推定は、AIにつながると表示されます。') : null,
      h('div', { class: 'bars' }, bars),
      h('div', { class: 'next' }, h('h3', {}, '次のおすすめ'), h('p', {}, latestSuggestion || (st.known.size ? localSuggestion(st.statuses) : '主食＋たんぱく質を、3〜4時間おきに。')))),
    h('p', { class: 'muted small center' }, NOT_TREATMENT),
  );
}
