// Claude artifact の中で、Claude に聞く（sample 機能）

export function artifactAI(sample) {
  async function complete({ system, messages, images = [] }) {
    // sample は system を持たないので、指示を最初の発言の頭に入れる
    const msgs = messages.map((m, i) => ({ role: m.role, content: i === 0 ? system + '\n\n---\n\n' + m.content : m.content }));
    const opts = { modelTier: 'default' };
    if (images.length) opts.images = images;
    const r = await sample(msgs, opts);
    return r?.text ?? '';
  }
  return { name: 'claude-artifact', complete };
}
