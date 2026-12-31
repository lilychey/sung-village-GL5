// バーコード（JAN/EAN/UPC）の確認と、商品情報の検索

export function validBarcode(code) {
  const s = String(code ?? '').replace(/\s/g, '');
  if (!/^\d{8}$|^\d{12,13}$/.test(s)) return false;
  const digits = [...s].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((a, d, i) => a + d * (i % 2 === 0 ? 3 : 1), 0);
  return (10 - (sum % 10)) % 10 === check;
}

const num = v => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined);

export function parseOffProduct(json) {
  if (!json || json.status !== 1 || !json.product) return null;
  const p = json.product, n = p.nutriments || {};
  const per100g = {
    kcal: num(n['energy-kcal_100g']), protein: num(n.proteins_100g), fat: num(n.fat_100g), carbs: num(n.carbohydrates_100g),
    fiber: num(n.fiber_100g), calcium: num(n.calcium_100g) != null ? n.calcium_100g * 1000 : undefined, iron: num(n.iron_100g) != null ? n.iron_100g * 1000 : undefined,
    salt: num(n.salt_100g),
  };
  for (const k of Object.keys(per100g)) if (per100g[k] === undefined) delete per100g[k];
  return { name: p.product_name_ja || p.product_name || '', brand: p.brands || '', serving: p.serving_size || '', per100g };
}

// 独立アプリでは Open Food Facts、Claude の中ではウェブ検索で調べる
export async function lookupProduct(code, { fetch: f = null, sample = null, webSearch = false } = {}) {
  if (!validBarcode(code)) return null;
  if (f) {
    try {
      const r = await f(`https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=product_name,product_name_ja,brands,serving_size,nutriments`);
      if (r.ok) { const p = parseOffProduct(await r.json()); if (p) return p; }
    } catch { /* 見つからなければ次へ */ }
  }
  if (sample) {
    try {
      const r = await sample(`JANコード ${code} の商品名・メーカー・100gあたりの栄養成分（kcal, protein, fat, carbs, salt）を調べ、次のJSONだけで答えてください。見つからなければ {"name":""}。{"name":"","brand":"","per100g":{}}`, webSearch ? { webSearch: true } : {});
      const m = String(r?.text ?? '').match(/\{[\s\S]*\}/);
      const j = m ? JSON.parse(m[0]) : null;
      if (j && j.name) {
        const per100g = {};
        for (const [k, v] of Object.entries(j.per100g || {})) if (num(v) !== undefined) per100g[k] = v;
        return { name: String(j.name), brand: String(j.brand || ''), serving: '', per100g, sources: r.sources || [] };
      }
    } catch { /* 見つからない */ }
  }
  return null;
}
