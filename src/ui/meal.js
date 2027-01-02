// 食事の記録とフィードバック
import { h, chips, watchRisk, sourcesView, fmtTime, localInputValue, startOfToday, breakdownView } from './dom.js';
import { CRAVING_TYPES, FEELINGS, TRIGGERS, BODY_SIGNS, cravingInsights, bodyInsights } from '../craving.js';
import { buildMealMessages, parseMealResult } from '../prompts.js';
import { newId } from '../store/index.js';
import { resizeImage } from '../env.js';
import { todayState } from './home.js';

function feedbackCard(m, showCalories) {
  return h('article', { class: 'card meal' },
    h('p', { class: 'muted small' }, fmtTime(m.time), m.isBinge ? '・過食の記録' : ''),
    m.text ? h('p', {}, m.text) : null,
    m.feedback ? h('div', { class: 'coach' }, h('strong', {}, 'ミナ'), h('p', {}, m.feedback)) : null,
    m.suggestion ? h('p', { class: 'next-inline' }, '次のおすすめ：', m.suggestion) : null,
    breakdownView(m, showCalories),
    sourcesView(m.sources));
}

export async function render(root, ctx) {
  const { store, settings, coach } = ctx;
  const draft = { isBinge: false, cravings: [], feeling: [], triggers: [], body: [] };
  let photo = null;

  const banner = h('div', { hidden: true });
  const file = h('input', { type: 'file', id: 'meal-photo', accept: 'image/*', capture: 'environment' });
  const preview = h('img', { class: 'preview', alt: '', hidden: true });
  file.addEventListener('change', async () => {
    const f = file.files?.[0];
    if (!f) return;
    try { photo = await resizeImage(f); } catch { photo = f; }
    preview.src = URL.createObjectURL(photo);
    preview.hidden = false;
  });
  const time = h('input', { type: 'datetime-local', id: 'meal-time', value: localInputValue(new Date()) });
  const text = h('textarea', { id: 'meal-text', rows: 2, placeholder: '例：ご飯180g、鮭、ほうれん草のおひたし' });
  const mood = h('input', { type: 'range', id: 'meal-mood', min: 0, max: 10, value: 0 });
  const moodOut = h('output', {}, '0');
  mood.addEventListener('input', () => { moodOut.textContent = mood.value; });
  const thought = h('textarea', { id: 'meal-thought', rows: 2, placeholder: '書かなくても大丈夫です' });

  const feelingText = h('input', { type: 'text', id: 'meal-feeling-text', placeholder: 'ほかの気持ち（自由に）' });
  const bodyChips = chips(BODY_SIGNS, [], v => { draft.body = v; }, '体の感じ');
  const chipSets = [
    bodyChips,
    chips(CRAVING_TYPES, [], v => { draft.cravings = v; }, '食べたものの種類'),
    chips(FEELINGS, [], v => { draft.feeling = v; }, '食べる前の気持ち'),
    chips(TRIGGERS, [], v => { draft.triggers = v; }, 'きっかけ'),
  ];
  const bingeBox = h('div', { class: 'binge-box', hidden: true },
    h('p', { class: 'muted small' }, '責めるためではなく、何を欲していたかを一緒に知るための記録です。'),
    h('h3', {}, '食べたものの種類'), chipSets[1],
    h('h3', {}, '食べる前の気持ち'), chipSets[2], feelingText,
    h('h3', {}, 'きっかけ'), chipSets[3]);
  const bingeToggle = h('input', { type: 'checkbox', id: 'meal-binge' });
  bingeToggle.addEventListener('change', () => { draft.isBinge = bingeToggle.checked; bingeBox.hidden = !bingeToggle.checked; });

  const status = h('div', { class: 'status', 'aria-live': 'polite' });
  const list = h('div', { class: 'list' });
  const save = h('button', { type: 'submit', class: 'btn primary' }, '記録する');

  async function refreshList() {
    const meals = await store.listMeals(startOfToday());
    list.replaceChildren(h('h2', {}, '今日の記録'), ...(meals.length ? [...meals].reverse().map(m => feedbackCard(m, settings.showCalories)) : [h('p', { class: 'muted' }, 'まだ記録がありません。')]));
  }

  const form = h('form', { class: 'card form' },
    banner,
    h('label', { for: 'meal-photo' }, '写真（保存はされません）'), file, preview,
    h('label', { for: 'meal-time' }, '食べた時刻'), time,
    h('label', { for: 'meal-text' }, '内容のメモ'), text,
    h('label', { for: 'meal-mood' }, 'そわそわ度 ', moodOut, ' / 10'), mood,
    h('label', { for: 'meal-thought' }, 'その時の気持ち・考え'), thought,
    h('p', { class: 'label' }, '体の感じ（あれば）'), bodyChips,
    h('label', { class: 'check' }, bingeToggle, ' 過食だった'),
    bingeBox,
    save, status);
  watchRisk(form, banner);

  form.addEventListener('submit', async e => {
    e.preventDefault();
    save.disabled = true;
    const before = await todayState(store);
    const meal = {
      id: newId(), time: new Date(time.value || Date.now()).toISOString(), text: text.value.trim(),
      mood: Number(mood.value), thought: thought.value.trim(),
      isBinge: draft.isBinge, cravings: draft.isBinge ? draft.cravings : [], feeling: draft.isBinge ? draft.feeling : [],
      feelingText: draft.isBinge ? feelingText.value.trim() : '', triggers: draft.isBinge ? draft.triggers : [], body: draft.body,
      nutrients: null, feedback: '', suggestion: '', sources: [],
    };
    try {
      await store.addMeal(meal);
    } catch {
      status.textContent = '保存できませんでした。もう一度試してください。';
      save.disabled = false;
      return;
    }
    status.textContent = '記録しました。';
    const ai = ctx.ai;
    const bodyNotes = bodyInsights({ body: meal.body, isBinge: meal.isBinge, triggers: meal.triggers });
    if (!ai) {
      status.textContent = '記録しました。（AIにつながっていないので、栄養の推定はお休み）';
      if (bodyNotes.length) {
        Object.assign(meal, { feedback: bodyNotes.map(b => b.text).join('\n'), sources: [...new Set(bodyNotes.flatMap(b => b.kb))] });
        await store.updateMeal(meal);
      }
    } else {
      status.textContent = '記録しました。ミナが見ています…';
      try {
        const insights = [...(meal.isBinge ? cravingInsights({ cravings: meal.cravings, triggers: meal.triggers, feeling: meal.feeling, hours: before.hours, statuses: before.statuses, traits: settings.traits }) : []), ...bodyNotes];
        const req = buildMealMessages({ coach, meal, today: before.total, showCalories: settings.showCalories, traits: settings.traits, insights });
        const out = parseMealResult(await ai.complete({ ...req, images: photo ? [photo] : [] }));
        const kb = [...new Set([...out.sources, ...insights.flatMap(i => i.kb)])];
        Object.assign(meal, out, { sources: kb });
        await store.updateMeal(meal);
        status.textContent = out.nutrients ? '記録しました。' : '記録しました。（栄養は推定できませんでした）';
      } catch (err) {
        status.textContent = err?.code === 'rate_limited' ? '記録しました。（AIが混み合っているので、少し時間をおいてください）' : err?.code === 'timeout' ? '記録しました。（AIの返事が来なかったので、栄養の推定はお休み）' : '記録しました。（AIにつながらず、栄養の推定はお休み）';
      }
    }
    form.reset();
    time.value = localInputValue(new Date());
    mood.value = '0';
    moodOut.textContent = '0';
    preview.hidden = true;
    photo = null;
    bingeBox.hidden = true;
    chipSets.forEach(c => c.reset());
    Object.assign(draft, { isBinge: false, cravings: [], feeling: [], triggers: [], body: [] });
    save.disabled = false;
    await refreshList();
  });

  root.replaceChildren(h('h1', {}, '食事の記録'), form, list);
  await refreshList();
}
