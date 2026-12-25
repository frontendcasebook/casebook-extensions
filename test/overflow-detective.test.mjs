import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { bookmarklet, WHY } from '../node_modules/@frontendcasebook/layout-lint/lib/overflow-detective.mjs';
import { overflowDetective } from '../scripts/sync.mjs';

const TOKEN = 'q9Xc2LmP8vRt4KsW1nYb7HdJ3fGa6ZeU0oTi5yQwBxNlMkVjCuSrApDgEhq9Xc2LmP8vRt4KsW1nYb7HdJ3f';
const HEAD = '<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;font:16px/1.4 sans-serif}</style>';
const PAGES = [
  ['clean', '<h1>A short title</h1><p>Plain text that wraps the way text should.</p>', 'No sideways scroll at 375px wide.'],
  ['word', `<p>${TOKEN}</p>`, WHY.word],
  ['flex', `<div style="display:flex;gap:8px"><b>Owner</b><span>${TOKEN}</span></div>`, WHY.flex],
  ['grid', `<div style="display:grid;grid-template-columns:1fr 1fr"><div>${TOKEN}</div><div>Status</div></div>`, WHY.grid],
  ['media', '<img width="640" height="80" alt="Chart" src="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%2280%22/%3E">', WHY.media],
  ['nowrap', '<p style="white-space:nowrap">Quarterly revenue for the northern region and all of its partners</p>', WHY.nowrap],
  ['positioned', '<p>Inbox</p><span style="position:absolute;top:8px;left:320px;width:160px">12 unread</span>', WHY.positioned],
  ['moved', '<p style="transform:translateX(240px)">A banner nudged sideways</p>', WHY.moved],
  ['wide', '<div style="width:640px">A table wrapper with a fixed width</div>', WHY.wide],
  ['cut', '<p style="width:120px;overflow:hidden;white-space:nowrap">A label far longer than its box</p>', '1 box cuts text off with overflow: hidden.'],
];
const body = (name) => PAGES.find((p) => p[0] === name)[1];

let server;
let base;
let context;
let worker;
before(async () => {
  server = createServer((req, res) => {
    const [, kind, name] = req.url.split('/');
    if (kind === 'csp') {
      res.setHeader('content-security-policy', "script-src 'self'");
      return res.setHeader('content-type', 'text/html').end(`${HEAD}${body(name)}<p><a id="bm" href="${bookmarklet()}">Overflow Detective</a></p>`);
    }
    res.setHeader('content-type', 'text/html').end(PAGES.some((p) => p[0] === name) ? `${HEAD}${body(name)}` : 'not found');
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const dir = await mkdtemp(join(tmpdir(), 'overflow-detective-'));
  await cp('extensions/overflow-detective', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  // activeTab needs a real toolbar click, so the test copy gets host access instead.
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'] }));
  context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 375, height: 700 }, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
});
after(async () => {
  await context?.close();
  server?.close();
});

const click = (page) => worker.evaluate(async (url) => run((await chrome.tabs.query({ url }))[0]), page.url());
const html = (page) => page.evaluate(() => [...document.body.querySelectorAll('*')].map((el) => `${el.tagName} ${el.style.cssText}`).join('\n') + document.body.innerText);
const panel = (page) => page.evaluate(() => ({
  text: document.getElementById('casebook-overflow')?.innerText ?? null,
  outlined: [...document.querySelectorAll('[data-casebook-outline]')].map((el) => el.tagName + el.getAttribute('style')),
}));

test('the committed detector is what the sync script writes from layout-lint', async () => {
  assert.equal(await readFile('extensions/overflow-detective/detector.js', 'utf8'), await overflowDetective());
});

test('on ten pages the extension shows what the bookmarklet shows, names the cause, and clears up', async () => {
  const code = decodeURIComponent(bookmarklet().slice('javascript:'.length));
  const page = await context.newPage();
  for (const [name, , expected] of PAGES) {
    await page.goto(`${base}/p/${name}`);
    const before = await html(page);
    await page.evaluate(code);
    const fromBookmarklet = await panel(page);
    await page.evaluate(code);
    await click(page);
    await page.locator('#casebook-overflow').waitFor();
    const fromExtension = await panel(page);
    assert.deepEqual(fromExtension, fromBookmarklet, name);
    assert.ok(fromExtension.text.includes(expected), `${name}: ${fromExtension.text}`);
    await click(page);
    await page.locator('#casebook-overflow').waitFor({ state: 'detached' });
    assert.equal(await html(page), before, `${name} is left as it was`);
  }
  await page.close();
});

test('where the page blocks bookmarklets with a CSP, the extension still runs', async () => {
  const page = await context.newPage();
  const blocked = new Promise((done) => page.on('console', (m) => /Content Security Policy/.test(m.text()) && done(true)));
  await page.goto(`${base}/csp/flex`);
  await page.click('#bm');
  assert.equal(await blocked, true);
  assert.equal(await page.locator('#casebook-overflow').count(), 0);
  await click(page);
  await assert.doesNotReject(page.locator('#casebook-overflow').waitFor());
  assert.match((await panel(page)).text, /The page scrolls \d+px sideways at 375px wide\./);
  await page.close();
});

test('on a page closed to extensions it says so on the button', async () => {
  const page = await context.newPage();
  await page.goto('chrome://version/');
  await page.bringToFront();
  const badge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await run(tab);
    return [await chrome.action.getBadgeText({ tabId: tab.id }), await chrome.action.getTitle({ tabId: tab.id })];
  });
  assert.equal(badge[0], '!');
  assert.match(badge[1], /can't run here/);
  await page.close();
});

test('the manifest fits every store: the narrowest permissions, no data collected, short text', async () => {
  const m = JSON.parse(await readFile('extensions/overflow-detective/manifest.json', 'utf8'));
  assert.deepEqual(m.permissions, ['activeTab', 'scripting']);
  assert.equal(m.host_permissions, undefined);
  assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  assert.ok(m.name.length <= 45 && m.description.length <= 132, `${m.name.length} ${m.description.length}`);
});

test('in Firefox, the same click handler shows what the bookmarklet shows on the ten pages', async () => {
  const { launchFirefox } = await import('./bidi.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'overflow-detective-ff-'));
  await cp('extensions/overflow-detective', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'] }));
  // BiDi can't press the toolbar button, so the test copy calls run() when a page loads.
  await writeFile(join(dir, 'background.js'), `${await readFile(join(dir, 'background.js'), 'utf8')}\nchrome.tabs.onUpdated.addListener((id, info, tab) => info.status === 'complete' && tab.url.startsWith('${base}') && run(tab));\n`);
  const ff = await launchFirefox();
  try {
    assert.equal(await ff.install(dir), 'overflow-detective@frontendcasebook.com');
    const code = JSON.stringify(decodeURIComponent(bookmarklet().slice('javascript:'.length)));
    const read = `(() => { const t = document.getElementById('casebook-overflow')?.innerText ?? null; return JSON.stringify([t, [...document.querySelectorAll('[data-casebook-outline]')].length]); })()`;
    const wait = `new Promise((done) => { const t = setInterval(() => document.getElementById('casebook-overflow') && (clearInterval(t), done(true)), 25); setTimeout(() => done(false), 5000); })`;
    for (const [name, , expected] of PAGES) {
      await ff.goto(`${base}/p/${name}`);
      assert.equal(await ff.eval(wait), true, `${name}: no panel in Firefox`);
      const fromExtension = JSON.parse(await ff.eval(read));
      await ff.eval(`(0, eval)(${code})`);
      await ff.eval(`(0, eval)(${code})`);
      assert.deepEqual(fromExtension, JSON.parse(await ff.eval(read)), name);
      assert.ok(fromExtension[0].includes(expected), `${name}: ${fromExtension[0]}`);
    }
    await ff.goto(`${base}/csp/flex`);
    assert.equal(await ff.eval(wait), true, 'the CSP page gets the panel in Firefox');
  } finally {
    await ff.close();
  }
});
