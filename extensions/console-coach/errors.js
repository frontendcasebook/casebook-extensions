export const MAX_LINES = 5000;

export const norm = (s) => s.replace(/[‘’‚‛`´]/g, "'").replace(/[“”„‟″]/g, '"').replace(/\s+/g, ' ').trim().toLowerCase();
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function prepare({ groups, symptoms = [], signatures = [] }) {
  const patterns = groups.flatMap((g) => g.messages.map((m) => {
    const parts = norm(m.text).split('{}');
    return { ...m, sourceUrl: m.url, slug: g.slug, title: g.title, url: g.url, parts, key: parts.reduce((a, b) => (b.length > a.length ? b : a)), literal: parts.join('').length, re: new RegExp(parts.map(escape).join('.*?')) };
  }));
  return {
    patterns,
    symptoms: symptoms.map((s) => ({ ...s, key: norm(s.text) })),
    signatures: signatures.map((s) => ({ ...s, key: norm(s.match) })),
  };
}

function matchLine(line, data) {
  const n = norm(line);
  if (!n) return null;
  let best = null;
  for (const p of data.patterns) if ((!best || p.literal > best.literal) && n.includes(p.key) && p.re.test(n)) best = p;
  if (best) return { tier: 'message', slug: best.slug, title: best.title, url: best.url, browser: best.browser, template: best.text, source: best.source, sourceUrl: best.sourceUrl };
  const s = data.symptoms.find((x) => n.includes(x.key));
  if (s) return { tier: 'symptom', slug: s.slug, title: s.title, url: s.url, template: s.text, source: s.source };
  const g = data.signatures.find((x) => n.includes(x.key));
  if (g) return { tier: 'signature', slug: g.slug, title: g.title, url: g.url, template: g.match };
  return null;
}

export function lookup(text, data) {
  const all = text.split(/\r?\n/).filter((l) => l.trim());
  const lines = all.slice(0, MAX_LINES);
  const found = new Map();
  let matched = 0;
  for (const line of lines) {
    const hit = matchLine(line, data);
    if (!hit) continue;
    matched++;
    const key = `${hit.slug}\n${hit.template}`;
    const r = found.get(key) || found.set(key, { ...hit, count: 0, example: line.trim().slice(0, 300) }).get(key);
    r.count++;
  }
  let partial = false;
  if (!found.size) {
    const n = norm(text);
    if (n.length >= 12) {
      for (const p of data.patterns) {
        if (!p.parts.some((part) => part.includes(n))) continue;
        found.set(`${p.slug}\n${p.text}`, { tier: 'partial', slug: p.slug, title: p.title, url: p.url, browser: p.browser, template: p.text, source: p.source, sourceUrl: p.sourceUrl, count: 1, example: text.trim().slice(0, 300) });
        partial = true;
      }
    }
  }
  return { lines: lines.length, truncated: all.length - lines.length, matched, partial, results: [...found.values()].sort((a, b) => b.count - a.count) };
}
