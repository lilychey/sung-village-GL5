// Claude artifact の中で、Claude に聞く（sample 機能）

export function artifactAI(sample, timeoutMs = 60000) {
  async function complete({ system, messages, images = [] }) {
    // sample は system を持たないので、指示を最初の発言の頭に入れる
    const msgs = messages.map((m, i) => ({ role: m.role, content: i === 0 ? system + '\n\n---\n\n' + m.content : m.content }));
    const ctl = new AbortController();
    const opts = { modelTier: 'default', signal: ctl.signal };
    if (images.length) opts.images = images;
    let timer;
    const timeout = new Promise((_, rej) => { timer = setTimeout(() => { ctl.abort(); const e = new Error('AI_TIMEOUT'); e.code = 'timeout'; rej(e); }, timeoutMs); });
    try {
      const r = await Promise.race([sample(msgs, opts), timeout]);
      return r?.text ?? '';
    } finally { clearTimeout(timer); }
  }
  return { name: 'claude-artifact', complete };
}
