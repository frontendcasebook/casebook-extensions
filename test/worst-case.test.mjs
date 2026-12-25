import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { scan } from '@frontendcasebook/layout-lint';
import { worstCase, worstCaseVariants } from '../scripts/sync.mjs';

const APP = `<!doctype html><meta name="viewport" content="width=device-width"><title>Team</title>
<style>body{margin:0;font:16px/1.4 sans-serif}.card{display:flex;gap:8px}ul{margin:0;padding:0;list-style:none}</style>
<body aria-busy="true"><div class="card"><b>Name</b><span class="name"></span></div><ul class="items"></ul><p class="count"></p>
<script>
const xhr = (url, type) => new Promise((done) => { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = type; x.onload = () => done(type === 'json' ? x.response : JSON.parse(x.responseText)); x.send(); });
Promise.all([fetch('/api/user').then((r) => (document.body.dataset.url = r.url, r.json())), xhr('/api/items', ''), xhr('/api/stats', 'json')]).then(([user, items, stats]) => {
  document.querySelector('.name').textContent = user.name;
  document.querySelector('.items').append(...items.map((i) => Object.assign(document.createElement('li'), { textContent: i.title })));
  document.querySelector('.count').textContent = stats.open;
  document.body.removeAttribute('aria-busy');
});
</script>`;
const API = { '/api/user': { name: 'Ann Lee' }, '/api/items': [{ id: '1', title: 'First' }, { id: '2', title: 'Second' }], '/api/stats': { open: 3 } };

let server;
let base;
before(async () => {
  server = createServer((req, res) => {
    if (API[req.url]) return res.setHeader('content-type', 'application/json; charset=utf-8').end(JSON.stringify(API[req.url]));
    res.setHeader('content-type', 'text/html').end(req.url === '/app' ? APP : 'not found');
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());

// The test copy has host access already, so the popup's permission request resolves without a prompt.
async function testCopy(extra = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'worst-case-'));
  await cp('extensions/worst-case', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'], ...extra }));
  return dir;
}

test('the committed rewrite script and variant list are what the sync script writes', async () => {
  assert.equal(await readFile('extensions/worst-case/worst-case.js', 'utf8'), await worstCase());
  assert.equal(await readFile('extensions/worst-case/variants.json', 'utf8'), await worstCaseVariants());
});

test('in Chromium the switch breaks the sample app with worst-case data, and off restores it', async () => {
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await testCopy({ key: der.toString('base64') });
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 375, height: 700 }, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  try {
    const app = await context.newPage();
    await app.goto(`${base}/app`);
    await app.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
    assert.deepEqual(await scan(app, { widths: [375] }), []);
    const ext = await context.newPage();
    await ext.goto(`chrome-extension://${id}/popup.html`);
    const tabId = await ext.evaluate((url) => chrome.tabs.query({ url }).then(([t]) => t.id), `${base}/*`);
    const open = async (tab = tabId) => {
      const p = await context.newPage();
      await p.goto(`chrome-extension://${id}/popup.html?tab=${tab}`);
      await p.locator('#status:not(:empty)').waitFor();
      return p;
    };

    let popup = await open();
    assert.match(await popup.textContent('#status'), /^Off\./);
    assert.equal(await popup.locator('#variant option').count(), 13);
    await popup.selectOption('#variant', 'No spaces');
    const reloaded = app.waitForEvent('load');
    await popup.click('text=Turn on and reload');
    await reloaded;
    await app.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
    assert.match(await app.textContent('.name'), /^q9Xc2LmP8vRt/);
    assert.match(await app.textContent('.items li'), /^q9Xc2LmP8vRt/);
    assert.equal(await app.textContent('.count'), '3');
    assert.match(await app.title(), /^\[Worst case: No spaces\] Team$/);
    assert.equal(await app.getAttribute('body', 'data-url'), `${base}/api/user`, 'a rewritten response keeps its URL');
    const faults = await scan(app, { widths: [375] });
    assert.ok(faults.some((f) => f.path.includes('span.name')), JSON.stringify(faults));

    const other = await context.newPage();
    await other.goto(`${base}/app`);
    await other.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
    assert.equal(await other.textContent('.name'), 'Ann Lee', 'another tab on the same site is untouched');

    popup = await open();
    assert.match(await popup.textContent('#status'), /^On: .*"No spaces"/);
    const restored = app.waitForEvent('load');
    await popup.click('text=Turn off and reload');
    await restored;
    await app.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
    assert.equal(await app.textContent('.name'), 'Ann Lee');
    assert.equal(await app.title(), 'Team');
    assert.deepEqual(await scan(app, { widths: [375] }), []);
    assert.deepEqual(await ext.evaluate(() => chrome.scripting.getRegisteredContentScripts()), []);

    const closed = await open(await ext.evaluate(() => chrome.tabs.create({ url: 'chrome://version/', active: false }).then((t) => t.id)));
    assert.match(await closed.textContent('#status'), /can't run on this page/);
    assert.equal(await closed.locator('#form').isHidden(), true);
  } finally {
    await context.close();
  }
});

test('in Firefox the switch rewrites fetch and XHR responses, and off restores them', async () => {
  const { launchFirefox } = await import('./bidi.mjs');
  const uuid = randomUUID();
  const ff = await launchFirefox({ prefs: { 'extensions.webextensions.uuids': JSON.stringify({ 'worst-case@frontendcasebook.com': uuid }) } });
  const until = async (expression, what) => {
    for (const end = Date.now() + 10000; Date.now() < end; await new Promise((r) => setTimeout(r, 100))) {
      if (await ff.eval(`(() => { try { return ${expression}; } catch { return false; } })()`).catch(() => false)) return;
    }
    assert.fail(`Firefox never showed ${what}`);
  };
  const text = (sel) => ff.eval(`document.querySelector('${sel}').textContent`);
  try {
    assert.equal(await ff.install(await testCopy()), 'worst-case@frontendcasebook.com');
    await ff.goto(`${base}/app`);
    await until(`document.querySelector('.name').textContent === 'Ann Lee'`, 'the real data');
    const ext = await ff.newTab();
    await ext.goto(`moz-extension://${uuid}/popup.html`);
    const tabId = await ext.eval(`chrome.tabs.query({ url: 'http://127.0.0.1/*' }).then(([t]) => t.id)`);
    const open = async () => {
      const p = await ff.newTab();
      await p.goto(`moz-extension://${uuid}/popup.html?tab=${tabId}`);
      await p.eval(`new Promise((done) => { const t = setInterval(() => !document.getElementById('form').hidden && (clearInterval(t), done()), 25); setTimeout(done, 5000); })`);
      return p;
    };

    let popup = await open();
    await popup.eval(`document.getElementById('variant').value = 'Not Latin, with emoji'`);
    await popup.click('#go');
    const world = 'Zoë Ñúñez 李小龍 👩🏽‍💻 Ελένη 🚀';
    await until(`document.querySelector('.name').textContent === '${world}' && document.querySelector('.count').textContent === '3'`, 'the rewritten user');
    assert.equal(await text('.items li'), world, 'XHR text responses are rewritten too');
    await until(`document.title === '[Worst case: Not Latin, with emoji] Team'`, 'the marked title');

    popup = await open();
    assert.match(await popup.eval(`document.getElementById('status').textContent`), /^On: /);
    await popup.click('#go');
    await until(`document.querySelector('.name').textContent === 'Ann Lee' && document.title === 'Team'`, 'the real data again');
    assert.equal(await text('.items li'), 'First');
  } finally {
    await ff.close();
  }
});

test('in Chromium a registered script does nothing on a site the user has not allowed', async () => {
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await mkdtemp(join(tmpdir(), 'worst-case-'));
  await cp('extensions/worst-case', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, key: der.toString('base64') }));
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  try {
    const ext = await context.newPage();
    await ext.goto(`chrome-extension://${id}/popup.html`);
    assert.equal(await ext.evaluate(() => chrome.permissions.contains({ origins: ['http://127.0.0.1/*'] })), false);
    await ext.evaluate(() => chrome.scripting.registerContentScripts([{ id: 'worst-case 127.0.0.1', matches: ['http://127.0.0.1/*'], js: ['worst-case.js'], world: 'MAIN', runAt: 'document_start' }]));
    const app = await context.newPage();
    await app.goto(`${base}/app`);
    await app.evaluate(() => sessionStorage.setItem('casebook-worst-case', 'No spaces'));
    await app.reload();
    await app.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
    assert.equal(await app.textContent('.name'), 'Ann Lee');
    assert.equal(await app.title(), 'Team');
  } finally {
    await context.close();
  }
});

test('the manifest asks for no site access until the switch is turned on', async () => {
  const m = JSON.parse(await readFile('extensions/worst-case/manifest.json', 'utf8'));
  assert.deepEqual(m.permissions, ['activeTab', 'scripting']);
  assert.equal(m.host_permissions, undefined);
  assert.deepEqual(m.optional_host_permissions, ['http://*/*', 'https://*/*']);
  assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  assert.ok(m.name.length <= 45 && m.description.length <= 132, `${m.name.length} ${m.description.length}`);
});
