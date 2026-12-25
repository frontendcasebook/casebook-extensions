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
