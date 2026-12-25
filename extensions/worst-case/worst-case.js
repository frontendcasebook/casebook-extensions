(() => {
const VARIANT = sessionStorage.getItem('casebook-worst-case');
if (!VARIANT) return;

const LONG = 'Maria-Fernanda Castellanos-Villanueva de la Torre, Head of Platform Reliability and Incident Response (EMEA)';
const TOKEN = 'q9Xc2LmP8vRt4KsW1nYb7HdJ3fGa6ZeU0oTi5yQwBxNlMkVjCuSrApDgEhq9Xc2LmP8vRt4KsW1nYb7HdJ3f';
const EMAIL = 'maria-fernanda.castellanos-villanueva@platform-reliability.example-of-a-long-domain.co.uk';
const URL_ = `https://exports.example-of-a-long-domain.co.uk/v2/projects/7731/exports/${TOKEN}.csv`;
const WORLD = 'Zoë Ñúñez 李小龍 👩🏽‍💻 Ελένη 🚀';
const RTL = 'محمد عبد الرحمن، مدير الموثوقية';
const MANY = 40;

const kind = (k, v) => {
  if (typeof v !== 'string') return null;
  if (/^[^\s@]+@[^\s@]+$/.test(v) || /e-?mail/i.test(k)) return 'email';
  if (/^https?:\/\//i.test(v) || /(^|_)(url|href|link)$/i.test(k)) return 'url';
  if (/^\d{4}-\d{2}-\d{2}([T ][\d:.]+)?(Z|[+-]\d{2}:?\d{2})?$/.test(v)) return 'date';
  if (/(^|_|-)(id|uuid|key|token|hash|sha|slug)$|Id$/i.test(k) || /^[0-9a-f-]{16,}$/i.test(v)) return 'id';
  return 'text';
};

const VARIANTS = [
  ['Long text', 'Every text field over 100 characters, with spaces; long emails, URLs and 80-character IDs.', { text: () => LONG, email: () => EMAIL, url: () => URL_, id: () => TOKEN }],
  ['No spaces', 'Every text field one 80-character token with nowhere to break.', { text: () => TOKEN, email: () => EMAIL, url: () => URL_, id: () => TOKEN }],
  ['Empty', 'Empty strings, zeros, false, and empty lists inside each item.', { text: () => '', email: () => '', url: () => '', id: () => '', number: () => 0, boolean: () => false, array: (a, level) => (level ? [] : a) }],
  ['No items', 'Every list empty, the whole result included: the empty state.', { array: () => [] }],
  ['One letter', 'Every text field a single character.', { text: () => 'Q', id: () => 'q' }],
  ['Huge numbers', 'Every number 12 digits long, decimals kept.', { number: (n) => (Number.isInteger(n) ? 123456789012 : 123456789012.99) * (n < 0 ? -1 : 1) }],
  ['Negative numbers', 'Every number below zero.', { number: (n) => (n > 0 ? -n : n === 0 ? -1 : n) }],
  ['Not Latin, with emoji', 'Accents, Chinese, Greek and emoji, including a joined emoji sequence.', { text: () => WORLD }],
  ['Right to left', 'Arabic text in every text field.', { text: () => RTL }],
  ['Far dates', 'Dates at the edges: 1 January 1970 and 31 December 9999.', { date: (v, i) => (i % 2 ? '9999-12-31T23:59:59Z' : '1970-01-01T00:00:00Z') }],
  ['One item', 'Every list cut to its first item.', { array: (a) => a.slice(0, 1) }],
  [`${MANY} items`, `Every list grown to ${MANY} items, IDs kept unique.`, { array: 'many' }],
  ['Nulls', 'Every value null, as a missing field often arrives.', { leaf: () => null }],
];

function apply(v, rule, key = '', state = { n: 0, depth: 0, level: 0 }) {
  if (Array.isArray(v)) {
    state.level++;
    const out = list(v, rule, key, state);
    state.level--;
    return out;
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, apply(x, rule, k, state)]));
  if (rule.leaf) return rule.leaf(v);
  const t = typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : kind(key, v);
  const f = t && rule[t];
  return f ? f(v, state.n++) : v;
}

function list(v, rule, key, state) {
  if (rule.array === 'many') {
    if (!v.length) return v;
    const count = state.depth ? 3 : MANY;
    state.depth++;
    const out = Array.from({ length: count }, (_, i) => suffix(apply(v[i % v.length], rule, key, state), i));
    state.depth--;
    return out;
  }
  const kept = rule.array ? rule.array(v, state.level - 1) : v;
  return kept.map((x) => apply(x, rule, key, state));
}

function suffix(v, i) {
  if (!i || !v || typeof v !== 'object' || Array.isArray(v)) return v;
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, kind(k, x) === 'id' ? `${x}-${i + 1}` : x]));
}

function worstCases(data) {
  if (!data || typeof data !== 'object') throw new Error('Paste a JSON object or array: the variants are built from its fields.');
  return VARIANTS.map(([name, about, rule]) => ({ name, about, data: apply(data, rule) }));
}

const rewrite = (data) => worstCases(data).find((v) => v.name === VARIANT).data;
const isJson = (type) => /\bjson\b/i.test(type ?? '');
const say = (url) => console.info(`Worst Case: rewrote ${url} as "${VARIANT}". Turn it off from the extension's button.`);

const realFetch = window.fetch;
window.fetch = async function (...args) {
  const res = await realFetch.apply(this, args);
  if (!isJson(res.headers.get('content-type'))) return res;
  try {
    const body = JSON.stringify(rewrite(await res.clone().json()));
    say(res.url);
    const out = new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
    return Object.defineProperties(out, { url: { value: res.url }, redirected: { value: res.redirected } });
  } catch {
    return res;
  }
};

const proto = XMLHttpRequest.prototype;
const realText = Object.getOwnPropertyDescriptor(proto, 'responseText').get;
const realResponse = Object.getOwnPropertyDescriptor(proto, 'response').get;
const done = new WeakMap();
const rewritten = (xhr) => {
  if (xhr.readyState !== 4 || !isJson(xhr.getResponseHeader('content-type'))) return undefined;
  if (!done.has(xhr)) {
    try {
      done.set(xhr, rewrite(xhr.responseType === 'json' ? realResponse.call(xhr) : JSON.parse(realText.call(xhr))));
      say(xhr.responseURL);
    } catch {
      done.set(xhr, undefined);
    }
  }
  return done.get(xhr);
};
Object.defineProperty(proto, 'responseText', {
  configurable: true,
  get() {
    const data = rewritten(this);
    return data === undefined ? realText.call(this) : JSON.stringify(data);
  },
});
Object.defineProperty(proto, 'response', {
  configurable: true,
  get() {
    if (!['', 'text', 'json'].includes(this.responseType)) return realResponse.call(this);
    const data = rewritten(this);
    if (data === undefined) return realResponse.call(this);
    return this.responseType === 'json' ? data : JSON.stringify(data);
  },
});

const mark = `[Worst case: ${VARIANT}] `;
const title = () => !document.title.startsWith(mark) && (document.title = mark + document.title);
document.addEventListener('DOMContentLoaded', () => {
  title();
  new MutationObserver(title).observe(document.head, { childList: true, subtree: true, characterData: true });
});
})();
