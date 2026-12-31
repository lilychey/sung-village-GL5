// 設定：表示、特性、AI接続、記録の書き出し・読み込み、相談先、根拠一覧
import { h, resourcesList, sourcesView, NOT_TREATMENT } from './dom.js';
import { KNOWLEDGE } from '../knowledge.js';
import { DEFAULT_MODELS } from '../ai/http.js';

const KEY = 'coach.apiKey';
export function readApiKey() { try { return localStorage.getItem(KEY) || ''; } catch { return ''; } }

export async function render(root, ctx) {
  const { store, env, onSettings } = ctx;
  const s = await store.getSettings();
  const save = async patch => { Object.assign(s, patch); await store.saveSettings(s); await onSettings(s); };
  const toggle = (id, label, val, onChange) => {
    const c = h('input', { type: 'checkbox', id, checked: val });
    c.addEventListener('change', () => onChange(c.checked));
    return h('label', { class: 'check', for: id }, c, ' ', label);
  };

  const provider = h('select', { id: 'set-provider' },
    [['auto', '自動（Claudeの中で使う）'], ['anthropic', 'Claude（APIキー）'], ['openai', 'ChatGPT・OpenAI互換（APIキー）'], ['gemini', 'Gemini（APIキー）']]
      .map(([v, t]) => h('option', { value: v, selected: s.provider === v }, t)));
  const model = h('input', { type: 'text', id: 'set-model', value: s.model, placeholder: '空欄なら既定のモデル' });
  const baseUrl = h('input', { type: 'text', id: 'set-baseurl', value: s.baseUrl, placeholder: 'OpenAI互換のときだけ（例：https://api.openai.com/v1）' });
  const key = h('input', { type: 'password', id: 'set-apikey', autocomplete: 'off', value: readApiKey(), placeholder: 'APIキー' });
  const aiNote = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const updateNote = () => {
    aiNote.textContent = provider.value === 'auto'
      ? (env.sample ? 'Claudeの中で動いているので、設定なしでAIが使えます。' : 'いまはClaudeの外なので、AIを使うにはサービスとAPIキーを選んでください。')
      : `APIキーはこの端末の中だけに保存され、選んだサービス以外には送られません。使うたびに料金がかかります。既定モデル：${DEFAULT_MODELS[provider.value]}`;
  };
  updateNote();
  const saveAi = h('button', { type: 'button', class: 'btn' }, 'AIの設定を保存');
  saveAi.addEventListener('click', async () => {
    try { key.value ? localStorage.setItem(KEY, key.value.trim()) : localStorage.removeItem(KEY); } catch { /* 保存できない環境 */ }
    await save({ provider: provider.value, model: model.value.trim(), baseUrl: baseUrl.value.trim() });
    aiNote.textContent = '保存しました。';
  });
  provider.addEventListener('change', updateNote);

  const io = h('textarea', { id: 'set-io', rows: 5, placeholder: '書き出したデータがここに出ます。読み込むときは、ここに貼り付けてください。' });
  const ioNote = h('p', { class: 'muted small', 'aria-live': 'polite' });
  const exportBtn = h('button', { type: 'button', class: 'btn' }, '書き出す');
  exportBtn.addEventListener('click', async () => {
    const json = JSON.stringify(await store.exportAll(), null, 1);
    io.value = json;
    try { await navigator.clipboard.writeText(json); ioNote.textContent = 'コピーしました。メモアプリなどに保存してください。'; }
    catch { ioNote.textContent = '上の文字をすべて選んでコピーしてください。'; }
    if (!env.inArtifact) {
      const a = h('a', { href: URL.createObjectURL(new Blob([json], { type: 'application/json' })), download: 'totonoe-note.json' }, 'ファイルとして保存');
      ioNote.append(' ', a);
    }
  });
  const fileIn = h('input', { type: 'file', id: 'set-file', accept: 'application/json,.json' });
  fileIn.addEventListener('change', async () => { io.value = await fileIn.files[0]?.text() ?? ''; });
  const importBtn = h('button', { type: 'button', class: 'btn' }, '読み込む');
  importBtn.addEventListener('click', async () => {
    try {
      const { added } = await store.importAll(JSON.parse(io.value));
      ioNote.textContent = `${added}件を読み込みました。`;
      await onSettings(await store.getSettings());
    } catch { ioNote.textContent = '読み込めませんでした。書き出したデータをそのまま貼り付けてください。'; }
  });

  root.replaceChildren(
    h('h1', {}, '設定'),
    h('section', { class: 'card' }, h('h2', {}, '表示'),
      toggle('set-cal', 'カロリーと数値を表示する', s.showCalories, v => save({ showCalories: v })),
      h('p', { class: 'muted small' }, '数字が気になってつらくなるときは、オフのままがおすすめです。')),
    h('section', { class: 'card' }, h('h2', {}, '特性に合わせる'),
      h('p', { class: 'muted small' }, '診断の有無は関係ありません。当てはまると思うものを選ぶと、表示とミナの話し方が変わります。'),
      toggle('set-adhd', 'ADHDの特性がある（時間を忘れやすい・衝動的に動きやすい）', s.traits?.adhd, v => save({ traits: { ...s.traits, adhd: v } })),
      toggle('set-asd', 'ASDの特性がある（空腹がわかりにくい・予定の変化がつらい）', s.traits?.asd, v => save({ traits: { ...s.traits, asd: v } }))),
    h('section', { class: 'card form' }, h('h2', {}, 'AIの接続'),
      h('label', { for: 'set-provider' }, 'つなぐAI'), provider,
      h('label', { for: 'set-model' }, 'モデル名'), model,
      h('label', { for: 'set-baseurl' }, 'Base URL'), baseUrl,
      h('label', { for: 'set-apikey' }, 'APIキー'), key, aiNote, saveAi),
    h('section', { class: 'card form' }, h('h2', {}, '記録の書き出し・読み込み'),
      h('p', { class: 'muted small' }, 'Claudeの中のアプリと独立アプリの間で、記録を移せます。APIキーは含まれません。'),
      exportBtn, io, h('label', { for: 'set-file' }, 'ファイルから読み込む'), fileIn, importBtn, ioNote),
    h('section', { class: 'card' }, h('h2', {}, '相談先'), resourcesList(), h('p', { class: 'small' }, NOT_TREATMENT)),
    h('section', { class: 'card' }, h('h2', {}, 'ミナが使う根拠'),
      h('p', { class: 'muted small' }, 'フィードバックは、この一覧の内容だけを根拠にします。'),
      sourcesView(KNOWLEDGE.map(k => k.id))),
  );
}
