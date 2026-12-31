// Claude artifact の db に保存するストア（本人だけが読めるパス）
import { DEFAULT_SETTINGS, since, withImportExport } from './common.js';

export function createArtifactStore(db, userId) {
  const base = 'data/users/' + userId;
  const clean = o => JSON.parse(JSON.stringify(o));
  // 偶数個の区切り＝ドキュメント、奇数個＝コレクション
  const put = kind => async item => { await db.doc(`${base}/lists/${kind}/${item.id}`).set(clean(item)); return item; };
  const list = kind => async s => {
    const snap = await db.collection(`${base}/lists/${kind}`).get();
    return since(snap.docs.map(d => ({ ...d.data() })), s);
  };
  return withImportExport({
    kind: 'artifact',
    addMeal: put('meals'),
    updateMeal: put('meals'),
    addSos: put('sos'),
    addChat: put('chat'),
    listChats: list('chat'),
    listMeals: list('meals'),
    listSos: list('sos'),
    async getSettings() {
      const snap = await db.doc(`${base}/prefs`).get();
      return { ...DEFAULT_SETTINGS, ...(snap.exists ? snap.data() : {}) };
    },
    saveSettings: async s => { await db.doc(`${base}/prefs`).set(clean(s)); },
  });
}
