// ストア共通の部品

export const DEFAULT_SETTINGS = Object.freeze({ showCalories: false, provider: 'auto', model: '', baseUrl: '', traits: Object.freeze({ adhd: false, asd: false }) });

export function newId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

export function since(list, sinceISO) {
  const t = sinceISO ? new Date(sinceISO).getTime() : -Infinity;
  return list.filter(x => new Date(x.time).getTime() >= t).sort((a, b) => a.time < b.time ? -1 : 1);
}

// raw = { list(kind), put(kind, item) }
export function withImportExport(api) {
  return {
    ...api,
    async exportAll() {
      return { version: 1, meals: await api.listMeals(null), sos: await api.listSos(null), chat: await api.listChats(null), settings: await api.getSettings() };
    },
    async importAll(data) {
      let added = 0;
      for (const [kind, add, list] of [['meals', api.addMeal, api.listMeals], ['sos', api.addSos, api.listSos], ['chat', api.addChat, api.listChats]]) {
        const have = new Set((await list(null)).map(x => x.id));
        for (const item of Array.isArray(data?.[kind]) ? data[kind] : []) {
          if (!item || typeof item.id !== 'string' || typeof item.time !== 'string' || have.has(item.id)) continue;
          await add(item);
          have.add(item.id);
          added++;
        }
      }
      if (data?.settings && typeof data.settings === 'object') {
        const cur = await api.getSettings();
        await api.saveSettings({ ...cur, showCalories: !!data.settings.showCalories, traits: { adhd: !!data.settings.traits?.adhd, asd: !!data.settings.traits?.asd } });
      }
      return { added };
    },
  };
}
