// 悩みに合わせた筋トレ・体を動かすメニュー
import { h, chips, sourcesView } from './dom.js';
import { CONCERNS, buildMenu } from '../training.js';

export async function render(root) {
  const state = { concerns: [], minutes: 10, afterBinge: false };
  const out = h('div', { class: 'menu-out', 'aria-live': 'polite' });

  const concernChips = chips(CONCERNS, [], v => { state.concerns = v; draw(); }, '悩み');
  const minutes = h('select', { id: 'move-min' },
    [5, 10, 15].map(m => h('option', { value: String(m), selected: m === 10 }, `${m}分くらい`)));
  minutes.addEventListener('change', () => { state.minutes = Number(minutes.value); draw(); });
  const full = h('input', { type: 'checkbox', id: 'move-full' });
  full.addEventListener('change', () => { state.afterBinge = full.checked; draw(); });

  function draw() {
    const m = buildMenu(state);
    if (!m.items.length) { out.replaceChildren(h('p', { class: 'muted' }, m.notes[0])); return; }
    out.replaceChildren(
      h('h2', {}, '今日のメニュー'),
      h('ol', { class: 'menu' }, m.items.map(it => h('li', { class: 'card' },
        h('label', { class: 'check' }, h('input', { type: 'checkbox', 'aria-label': it.name + 'をやった' }), ' ', h('strong', {}, it.name)),
        h('p', { class: 'small muted' }, it.dose),
        h('p', {}, it.how),
        h('p', { class: 'small' }, '効果：', it.effect)))),
      h('h2', {}, 'このメニューの効果'),
      h('ul', {}, m.effects.map(e => h('li', {}, h('strong', {}, e.concern), '：', e.text))),
      h('div', { class: 'card note' }, m.notes.map(n => h('p', { class: 'small' }, n))),
      sourcesView(m.sources));
  }

  root.replaceChildren(
    h('h1', {}, 'からだを動かす'),
    h('p', { class: 'muted small' }, '気になることを選ぶと、筋トレとストレッチのメニューを組みます。食べた分を消すためではなく、体と気分を楽にするためのものです。'),
    h('div', { class: 'card form' },
      h('p', { class: 'label' }, '気になること（いくつでも）'), concernChips,
      h('label', { for: 'move-min' }, '時間'), minutes,
      h('label', { class: 'check' }, full, ' 今日は過食した・お腹がいっぱい')),
    out);
  draw();
}
