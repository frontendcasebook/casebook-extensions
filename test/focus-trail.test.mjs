import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const CSS = `body{margin:0;padding:16px;font:16px/1.4 sans-serif}
.skip{position:absolute;left:8px;top:-60px}.skip:focus{top:8px}
.tabs{display:flex;flex-direction:row-reverse;justify-content:flex-end;gap:8px}
.bare:focus{outline:none}
.shadow{outline:3px solid transparent;transition:outline-color .4s}.shadow:focus-visible{outline-color:blue}
.clear:focus{outline:3px solid transparent}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.box{display:inline-block;width:16px;height:16px;border:1px solid}.sr:focus-visible+.box{outline:2px solid green}
.field input{outline:none}.field:focus-within{box-shadow:0 0 0 2px green}
.pair{display:grid;grid-template-columns:1fr 1fr}.next{grid-column:2}.back{grid-column:1;grid-row:1}
.layout{display:grid;grid-template-columns:200px 1fr}.layout a{display:block}
.flat{display:contents;overflow:hidden}`;
const SEED = `<a class="skip" href="#main">Skip to content</a>
<header><a href="/">Home</a> <a href="/about">About</a></header>
<nav class="tabs"><button>First</button><button>Second</button><button>Third</button></nav>
<p><button class="bare">Save</button> <button class="shadow">Share</button> <button class="clear">Clear</button></p>
<p><label><input type="checkbox" class="sr"><span class="box"></span> Remember me</label></p>
<p><label><input type="checkbox" class="sr"> Subscribe</label></p>
<div class="field"><input placeholder="Search"></div>
<fieldset disabled><button>Disabled</button></fieldset><div hidden><button>Hidden</button></div>
<details><summary>More</summary><button>Inside</button></details>
<p><input type="radio" name="size" value="s"><input type="radio" name="size" value="m" checked><input type="radio" name="size" value="l"></p>
<div class="pair"><a class="next" href="#n">Next</a><a class="back" href="#b">Back</a></div>
<div class="layout"><aside><a href="#1">Side 1</a><a href="#2">Side 2</a><a href="#3">Side 3</a></aside><main id="main"><a href="#m">Main 1</a><div class="flat"><a href="#f">Flat</a></div></main></div>
<input tabindex="3" placeholder="Promo code">`;
const CLEAN = '<a href="/">Home</a> <button>Save</button> <input placeholder="Search">';
const page = (body, css = '') => `<!doctype html><meta name="viewport" content="width=device-width"><style>${css}</style>${body}`;
const EXPECTED = [
  '22 tab stops. Tab jumps against the reading order 4 times. 3 stops show nothing when it has focus.',
  'Tab 1 → 2 goes up, from "Promo code" to "Skip to content". tabindex="3" on input puts it ahead',
  'Tab 5 → 6 goes left, from "First" to "Second". flex-direction: row-reverse',
  'Tab 6 → 7 goes left, from "Second" to "Third". flex-direction: row-reverse',
  'Tab 16 → 17 goes left, from "Next" to "Back". Grid placement',
  'Tab 8, "Save" (p > button.bare): nothing on screen changes',
  'Tab 10, "Clear" (p > button.clear): nothing on screen changes',
  'For these, give :focus-visible an outline, or a box-shadow where the outline is turned off. Why outline: none hides the focus',
  'Tab 12, "Subscribe" (p > label > input.sr): focus lands on something nobody can see, because it is smaller than 2px.',
  'Show these when they have focus, or take them out of the Tab order.',
];

let server;
let base;
let context;
let worker;
before(async () => {
  server = createServer((req, res) => {
    if (req.url === '/csp') res.setHeader('content-security-policy', "default-src 'self'; style-src 'self'");
    res.setHeader('content-type', 'text/html').end(req.url === '/clean' ? page(CLEAN) : req.url === '/csp' ? page(SEED).replace(/<style>.*<\/style>/s, '') : page(SEED, CSS));
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
  const dir = await mkdtemp(join(tmpdir(), 'focus-trail-'));
  await cp('extensions/focus-trail', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  // activeTab needs a real toolbar click, so the test copy gets host access instead.
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'] }));
  context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 1000, height: 900 }, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
});
after(async () => {
  await context?.close();
  server?.close();
});

const click = (p) => worker.evaluate(async (url) => run((await chrome.tabs.query({ url }))[0]), p.url());
const READ = "[...document.querySelectorAll('#casebook-focus-trail p')].map((p) => p.textContent)";
const found = (lines) => EXPECTED.map((want) => lines.find((l) => l.startsWith(want)) ?? `missing: ${want}`);

test('on a seeded page it flags the order jumps with their cause, and the stops that show no focus', async () => {
  const p = await context.newPage();
  await p.goto(`${base}/seed`);
  await click(p);
  await p.locator('#casebook-focus-trail').waitFor({ state: 'attached' });
  const lines = await p.evaluate(READ);
  assert.deepEqual(lines.filter((l) => l.includes('"Flat"')), [], 'a display: contents box clips nothing');
  assert.deepEqual(found(lines).filter((l) => l.startsWith('missing')), [], lines.join('\n'));
  assert.equal(lines.length, EXPECTED.length, lines.join('\n'));
  assert.equal(await p.locator('#casebook-focus-trail span').count(), 10, 'badges on the 7 stops the jumps touch and the 3 unseen ones');
  await p.close();
});

test('a page with nothing wrong says so, and clicking again leaves the page and its focus as they were', async () => {
  const p = await context.newPage();
  await p.goto(`${base}/clean`);
  await p.focus('input');
  const html = await p.evaluate(() => document.documentElement.outerHTML);
  await click(p);
  await p.locator('#casebook-focus-trail').waitFor({ state: 'attached' });
  assert.deepEqual(await p.evaluate(READ), ['3 tab stops. Tab follows the reading order. Every stop shows when it has focus.']);
  await click(p);
  await p.locator('#casebook-focus-trail').waitFor({ state: 'detached' });
  assert.equal(await p.evaluate(() => document.documentElement.outerHTML), html);
  assert.equal(await p.evaluate(() => document.activeElement.placeholder), 'Search', 'clicking again gives focus back');
  await click(p);
  await p.locator('#casebook-focus-trail button').click();
  assert.equal(await p.evaluate(() => document.activeElement.placeholder), 'Search', 'Close gives focus back');
  await p.close();
});

test('it runs where a CSP blocks inline styles, and fades nothing in while it measures', async () => {
  const p = await context.newPage();
  await p.goto(`${base}/csp`);
  await click(p);
  await p.locator('#casebook-focus-trail').waitFor({ state: 'attached' });
  assert.match((await p.evaluate(READ))[0], /^22 tab stops\./);
  assert.equal(await p.evaluate(() => getComputedStyle(document.body).transitionProperty), 'all', 'the no-transition sheet is gone afterwards');
  await p.close();
});

test('on a page closed to extensions it says so on the button', async () => {
  const p = await context.newPage();
  await p.goto('chrome://version/');
  await p.bringToFront();
  const badge = await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    await run(tab);
    return [await chrome.action.getBadgeText({ tabId: tab.id }), await chrome.action.getTitle({ tabId: tab.id })];
  });
  assert.deepEqual([badge[0], /can't run here/.test(badge[1])], ['!', true]);
  await p.close();
});

test('in WebKit the same script flags the same things', async () => {
  const browser = await webkit.launch();
  try {
    const p = await browser.newPage({ viewport: { width: 1000, height: 900 } });
    await p.goto(`${base}/seed`);
    await p.addStyleTag({ content: '*, *::before, *::after { transition: none !important; }' });
    await p.evaluate(await readFile('extensions/focus-trail/trail.js', 'utf8'));
    const lines = await p.evaluate(READ);
    assert.deepEqual(found(lines).filter((l) => l.startsWith('missing')), [], lines.join('\n'));
    assert.equal(lines.length, EXPECTED.length, lines.join('\n'));
  } finally {
    await browser.close();
  }
});

test('in Firefox the extension flags the same things', async () => {
  const { launchFirefox } = await import('./bidi.mjs');
  const dir = await mkdtemp(join(tmpdir(), 'focus-trail-ff-'));
  await cp('extensions/focus-trail', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'] }));
  // BiDi can't press the toolbar button, so the test copy calls run() when a page loads.
  await writeFile(join(dir, 'background.js'), `${await readFile(join(dir, 'background.js'), 'utf8')}\nchrome.tabs.onUpdated.addListener((id, info, tab) => info.status === 'complete' && tab.url.startsWith('${base}') && run(tab));\n`);
  const ff = await launchFirefox();
  try {
    assert.equal(await ff.install(dir), 'focus-trail@frontendcasebook.com');
    await ff.goto(`${base}/seed`);
    const wait = `new Promise((done) => { const t = setInterval(() => document.getElementById('casebook-focus-trail') && (clearInterval(t), done(true)), 25); setTimeout(() => done(false), 5000); })`;
    assert.equal(await ff.eval(wait), true, 'no panel in Firefox');
    const lines = JSON.parse(await ff.eval(`JSON.stringify(${READ})`));
    assert.deepEqual(found(lines).filter((l) => l.startsWith('missing')), [], lines.join('\n'));
    assert.equal(lines.length, EXPECTED.length, lines.join('\n'));
  } finally {
    await ff.close();
  }
});

test('the manifest fits every store: the narrowest permissions, no data collected, short text', async () => {
  const m = JSON.parse(await readFile('extensions/focus-trail/manifest.json', 'utf8'));
  assert.deepEqual(m.permissions, ['activeTab', 'scripting']);
  assert.equal(m.host_permissions, undefined);
  assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  assert.ok(m.name.length <= 45 && m.description.length <= 132, `${m.name.length} ${m.description.length}`);
});
