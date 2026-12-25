import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium, firefox, webkit } from 'playwright';
import { coach } from '../extensions/console-coach/coach.js';
import atlas from '../extensions/console-coach/atlas.js';
import { HINTS } from '../extensions/console-coach/hints.js';
import { consoleAtlas, consoleMatcher } from '../scripts/sync.mjs';
import { openDevTools } from './devtools.mjs';

const catcher = await readFile('extensions/console-coach/catcher.js', 'utf8');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const APP = `<!doctype html><title>Shop</title><button id="load">Load orders</button>
<script>document.getElementById('load').onclick = () => setTimeout(() => { const items = undefined; items.map((x) => x); });</script>
<script>JSON.parse('<!doctype html>');</script>`;
// One uncaught error or unhandled rejection per case, thrown the way an app would.
const TRIGGERS = {
  'paste-error-without-learning': `setTimeout(() => { const items = undefined; items.map((x) => x); })`,
  'this-four-rules': `setTimeout(() => { const draft = { save() {}, run() { this.save(); } }; const run = draft.run; run.call({}); })`,
  'temporal-dead-zone-hooks': `setTimeout(() => { const load = () => normalize(); load(); const normalize = () => 1; })`,
  // Chromium tells the page nothing about a rejected res.json(), and WebKit nothing about a bare import() nobody awaits.
  'promise-chain-errors': `fetch('/page').then((r) => r.text()).then((text) => JSON.parse(text))`,
  'deploy-skew-chunk-404': `(async () => { await import('/missing-chunk.js'); })()`,
  'structured-clone-postmessage': `setTimeout(() => postMessage({ onDone: () => {} }, '*'))`,
  'fetch-race-abort': `(() => { const c = new AbortController(); fetch('/slow', { signal: c.signal }); c.abort(); fetch('/slow', { signal: AbortSignal.timeout(20) }); })()`,
  'local-storage-quota': `setTimeout(() => { for (let i = 0; i < 20; i++) localStorage.setItem('k' + i, 'x'.repeat(1e6)); })`,
};

let server;
let base;
before(async () => {
  server = createServer(async (req, res) => {
    if (req.url === '/slow') return setTimeout(() => res.end('{}'), 3000);
    if (req.url === '/missing-chunk.js') return res.writeHead(404).end('Not found');
    res.setHeader('content-type', 'text/html').end(req.url === '/app' ? APP : '<!doctype html><title>Page</title><p>Page');
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.closeAllConnections() || server.close());

test("every message in the atlas, in each browser's wording, reaches its case", () => {
  const slugs = new Set([...atlas.errors, ...atlas.signatures].map((x) => x.slug));
  assert.deepEqual([...slugs].filter((s) => !HINTS[s]), [], 'every case in the atlas has a hint');
  assert.deepEqual(Object.keys(HINTS).filter((s) => !slugs.has(s)), [], 'no hint is left over');
  const browsers = new Set();
  for (const g of atlas.errors) for (const m of g.messages) {
    const r = coach(`Uncaught ${m.text.replaceAll('{}', 'item')} at app.js:1:2`);
    assert.equal(r.slug, g.slug, `${m.browser}: ${m.text}`);
    assert.equal(r.browser, m.browser);
    assert.equal(r.url, `https://frontendcasebook.com/${g.slug}/`);
    assert.ok(r.concept && r.check.length === 3 && r.title, g.slug);
    for (const b of m.browser.replace(/, older versions$/, '').split(/, | or /)) browsers.add(b);
  }
  assert.deepEqual([...browsers].sort(), ['Chromium', 'Firefox', 'Safari']);
  const other = coach('Error: something only this app says');
  assert.equal(other.slug, null);
  assert.equal(other.url, 'https://frontendcasebook.com/errors/');
});

test('the atlas and matcher are the ones published in @frontendcasebook/explain', async () => {
  assert.equal(await readFile('extensions/console-coach/atlas.js', 'utf8'), await consoleAtlas(), 'run npm run sync');
  assert.equal(await readFile('extensions/console-coach/errors.js', 'utf8'), await consoleMatcher(), 'run npm run sync');
});

for (const [name, engine] of Object.entries({ Chromium: chromium, Firefox: firefox, WebKit: webkit })) {
  test(`in ${name} the panel's catcher sees each error, and its wording reaches the case`, async () => {
    const browser = await engine.launch();
    try {
      const page = await browser.newPage();
      await page.goto(`${base}/page`);
      assert.equal(await page.evaluate(catcher), 'Watching');
      for (const code of Object.values(TRIGGERS)) await page.evaluate((c) => void (0, eval)(c), code);
      await wait(1000);
      const caught = await page.evaluate(() => window.__casebookErrors.take());
      await page.evaluate(() => localStorage.clear());
      const found = caught.map((e) => [e.text, coach(e.text).slug, e.count]);
      for (const [text, slug] of found) assert.ok(slug, `${name}: "${text}" reaches no case`);
      for (const slug of Object.keys(TRIGGERS)) assert.ok(found.some(([, s]) => s === slug), `${name}: nothing caught for ${slug}\n${found.map(([t, s]) => `${s}  ${t}`).join('\n')}`);
      // WebKit rejects a timed-out fetch as AbortError too, so the two share one entry.
      assert.equal(found.filter(([, s]) => s === 'fetch-race-abort').reduce((n, [, , c]) => n + c, 0), 2, 'the cancelled and the timed-out fetch');
    } finally {
      await browser.close();
    }
  });
}

test("in Chromium's own DevTools the Coach panel asks four questions, then shows the hint and the case", async () => {
  const browser = await openDevTools('extensions/console-coach');
  try {
    const app = await browser.context.newPage();
    await app.goto(`${base}/app`);
    const { panel } = await browser.panel('/app', 'Coach');
    const until = (expr) => panel.run(`new Promise((done) => { const end = Date.now() + 8000; const t = setInterval(() => { const v = (${expr}); if (v || Date.now() > end) { clearInterval(t); done(v || null); } }, 50); })`);
    const errors = () => panel.run(`[...document.querySelectorAll('#errors button')].map((b) => b.firstChild.textContent)`);
    assert.ok(await until(`document.getElementById('status').textContent.startsWith('Watching')`), 'the panel starts watching');
    assert.deepEqual(await errors(), [], 'the error thrown while loading came before the panel');

    const loaded = app.waitForEvent('load');
    await panel.run(`document.getElementById('reload').click()`);
    await loaded;
    assert.ok(await until(`document.querySelectorAll('#errors button').length === 1`), 'Reload and watch catches the error thrown while loading');
    assert.match((await errors())[0], /SyntaxError: Unexpected token '<'/);

    await app.click('#load');
    assert.ok(await until(`document.querySelectorAll('#errors button').length === 2`));
    assert.equal((await errors())[1], "Uncaught TypeError: Cannot read properties of undefined (reading 'map')");
    await panel.run(`document.querySelectorAll('#errors button')[1].click()`);
    const ANSWERS = { repeat: 'Open the shop, press Load orders', where: 'app.js line 2, my click handler', guess: 'I think items is undefined because the orders have not loaded', test: 'Log items before the map' };
    const answer = (ids) => `for (const id of ${JSON.stringify(ids)}) document.getElementById(id).value = ${JSON.stringify(ANSWERS)}[id];
      document.querySelector('#questions [type=submit]').click();`;
    for (const left of Object.keys(ANSWERS)) {
      await panel.run(`document.getElementById('questions').reset()`);
      await panel.run(answer(Object.keys(ANSWERS).filter((id) => id !== left)));
      assert.equal(await panel.run(`document.getElementById('hint').hidden`), true, `no hint while "${left}" is unanswered`);
    }
    await panel.run(answer(Object.keys(ANSWERS)));
    const hint = await panel.run(`({ hidden: document.getElementById('hint').hidden, how: document.getElementById('how').textContent, checks: document.querySelectorAll('#check li').length, also: [...document.querySelectorAll('#also li')].map((li) => li.textContent.split(':')[0]), href: document.getElementById('case').href, title: document.getElementById('case').textContent, summary: document.getElementById('summary').value })`);
    assert.equal(hint.hidden, false);
    assert.equal(hint.how, 'Chromium prints this message.');
    assert.equal(hint.checks, 3);
    assert.deepEqual(hint.also, ['Firefox', 'Safari']);
    assert.equal(hint.href, 'https://frontendcasebook.com/paste-error-without-learning/');
    assert.equal(hint.title, HINTS['paste-error-without-learning'].title);
    assert.match(hint.summary, /^Error: Uncaught TypeError: Cannot read properties of undefined \(reading 'map'\)\n/);
    assert.match(hint.summary, /\nMy guess: I think items is undefined because the orders have not loaded\n/);

    await panel.run(`document.getElementById('paste').value = "Access to fetch at 'https://api.example/orders' from origin 'https://shop.example' has been blocked by CORS policy"; document.getElementById('use').click();`);
    await panel.run(answer(Object.keys(ANSWERS)));
    assert.deepEqual(await panel.run(`[document.getElementById('how').textContent, document.getElementById('case').href]`), ['No case explains this message yet.', 'https://frontendcasebook.com/errors/']);
  } finally {
    await browser.close();
  }
});

test('the manifest asks for no permissions and names DevTools as its only page', async () => {
  const m = JSON.parse(await readFile('extensions/console-coach/manifest.json', 'utf8'));
  assert.equal(m.permissions, undefined);
  assert.equal(m.host_permissions, undefined);
  assert.equal(m.background, undefined);
  assert.equal(m.devtools_page, 'devtools.html');
  assert.ok(m.description.length <= 132, `description is ${m.description.length} characters`);
  assert.ok(m.name.length <= 45);
});
