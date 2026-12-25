import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { createServer } from 'node:http';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { tape, measure } from '../extensions/stream-recorder/tape.js';

const recorder = await readFile('extensions/stream-recorder/recorder.js', 'utf8');
const SSE = [
  [0, 'data: {"type":"RUN_STARTED","threadId":"t1","runId":"r1"}\n\n'],
  [300, 'event: delta\ndata: {"text":"Hel"}\n\n'],
  [800, 'data: {"te'],
  [900, 'xt":"lo"}\n\n'],
  [1100, 'data: {"type":"RUN_FINISHED","threadId":"t1","runId":"r1"}\n\n'],
];
const NDJSON = [[0, '{"n":1}\n'], [200, '{"n":2}\n{"n":3}\n'], [600, '{"n":4}\n']];
const ES = [[0, 'event: tick\ndata: 1\n\n'], [250, 'event: tick\ndata: 2\n\n'], [500, 'data: plain\n\n']];
const APP = '<!doctype html><title>Chat</title><p>Chat</p>';
const ON_LOAD = '<!doctype html><title>Feed</title><script>fetch("/sse").then((r) => r.text()).then((t) => (document.title = "Feed loaded"));</script>';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

let server;
let base;
let cancelled = false;
before(async () => {
  server = createServer(async (req, res) => {
    const play = async (type, script, keepOpen) => {
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
      let at = 0;
      for (const [t, text] of script) {
        await wait(t - at);
        at = t;
        res.write(text);
      }
      if (!keepOpen) res.end();
    };
    if (req.url === '/sse') return play('text/event-stream', SSE);
    if (req.url === '/ndjson') return play('application/x-ndjson', NDJSON);
    if (req.url === '/es') return play('text/event-stream', ES, true);
    if (req.url === '/feed') return res.setHeader('content-type', 'text/html').end(ON_LOAD);
    if (req.url === '/json') return res.setHeader('content-type', 'application/json').end('{"ok":true}');
    if (req.url === '/forever') {
      res.on('close', () => (cancelled = true));
      res.writeHead(200, { 'content-type': 'text/event-stream' });
      const t = setInterval(() => res.write('data: tick\n\n'), 100);
      return res.on('close', () => clearInterval(t));
    }
    res.setHeader('content-type', 'text/html').end(APP);
  }).listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server?.close());

const near = (actual, expected, what) => assert.ok(actual >= expected - 40 && actual <= expected + 400, `${what}: ${actual} ms, expected about ${expected}`);

async function recordInPage(evaluate) {
  assert.equal(await evaluate(recorder), 'Recording');
  assert.equal(await evaluate(recorder), 'Already recording');
  return evaluate(`(async () => {
    const sse = await fetch('/sse').then((r) => r.text());
    const lines = await fetch('/ndjson', { method: 'POST' }).then((r) => r.text());
    await fetch('/json').then((r) => r.json());
    const es = new EventSource('/es');
    const got = [];
    es.addEventListener('tick', (e) => got.push(e.data));
    es.onmessage = (e) => got.push(e.data);
    await new Promise((done) => { const t = setInterval(() => got.length >= 3 && (clearInterval(t), done()), 20); });
    es.close();
    return JSON.stringify({ sse, lines, got, streams: window.__casebookStreams.take() });
  })()`).then(JSON.parse);
}

function checkRecording({ sse, lines, got, streams }) {
  assert.equal(sse, SSE.map(([, t]) => t).join(''), 'the page reads the same SSE body');
  assert.equal(lines, NDJSON.map(([, t]) => t).join(''), 'the page reads the same NDJSON body');
  assert.deepEqual(got, ['1', '2', 'plain'], 'the page gets every EventSource event');
  assert.deepEqual(streams.map((s) => `${s.method} ${new URL(s.url).pathname} ${s.kind}`), ['GET /sse sse', 'POST /ndjson lines', 'GET /es eventsource'], 'JSON replies are left out');

  const [s, n, e] = streams;
  assert.deepEqual(s.events.map((x) => [x.name, x.data]), [
    ['message', '{"type":"RUN_STARTED","threadId":"t1","runId":"r1"}'],
    ['delta', '{"text":"Hel"}'],
    ['message', '{"text":"lo"}'],
    ['message', '{"type":"RUN_FINISHED","threadId":"t1","runId":"r1"}'],
  ]);
  near(s.events[1].t - s.events[0].t, 300, 'gap before the second SSE event');
  near(s.events[2].t - s.events[0].t, 900, 'an event split over two chunks is timed by its last chunk');
  assert.equal(s.chunks.length, 5);
  near(measure(s).gap, 500, 'longest gap between chunks');
  assert.ok(s.end >= s.chunks.at(-1).t);

  assert.deepEqual(n.events.map((x) => x.data), ['{"n":1}', '{"n":2}', '{"n":3}', '{"n":4}']);
  near(n.events[3].t - n.events[0].t, 600, 'NDJSON gap');
  assert.deepEqual(e.events.map((x) => [x.name, x.data]), [['tick', '1'], ['tick', '2'], ['message', 'plain']]);
  near(e.events[1].t - e.events[0].t, 250, 'EventSource gap');
  return s;
}

test('in Chromium the recorder times each chunk and event, and the page reads the same bodies', async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(`${base}/app`);
    const s = checkRecording(await recordInPage((code) => page.evaluate(code)));

    const { default: saved } = await import(`data:text/javascript,${encodeURIComponent(tape(s))}`);
    assert.deepEqual(saved.agent.start.map(([t]) => t), s.events.map((x) => x.t), 'the tape keeps each event time');
    assert.deepEqual(saved.agent.start.map(([, x]) => x.type), ['RUN_STARTED', 'RAW', 'RAW', 'RUN_FINISHED']);
    assert.deepEqual(saved.agent.start[1][1], { type: 'RAW', event: { event: 'delta', data: { text: 'Hel' } }, source: `${base}/sse` });

    cancelled = false;
    await page.evaluate(async () => {
      const reader = (await fetch('/forever')).body.getReader();
      await reader.read();
      await reader.cancel();
    });
    for (let i = 0; i < 30 && !cancelled; i++) await wait(50);
    assert.equal(cancelled, true, "cancelling the page's reader still closes the connection");
  } finally {
    await browser.close();
  }
});

test('in Firefox the recorder times each chunk and event, and the page reads the same bodies', async () => {
  const { launchFirefox } = await import('./bidi.mjs');
  const ff = await launchFirefox();
  try {
    await ff.goto(`${base}/app`);
    checkRecording(await recordInPage((code) => ff.eval(code)));
  } finally {
    await ff.close();
  }
});

test('the panel lists the streams, shows the chunks and saves the tape', async () => {
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await mkdtemp(join(tmpdir(), 'stream-recorder-'));
  await cp('extensions/stream-recorder', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, key: der.toString('base64'), permissions: ['scripting'], host_permissions: ['<all_urls>'] }));
  // DevTools can't be driven here, so a stand-in runs the panel's eval in the app tab.
  await writeFile(join(dir, 'stand-in.js'), `const tabId = Number(new URLSearchParams(location.search).get('tab'));
chrome.devtools = { panels: { themeName: 'default' }, inspectedWindow: { eval(expression, done) {
  chrome.scripting.executeScript({ target: { tabId }, world: 'MAIN', func: (e) => { try { return { value: (0, eval)(e) }; } catch (err) { return { error: String(err) }; } }, args: [expression] })
    .then(([r]) => (r.result.error ? done(undefined, { isException: true, value: r.result.error }) : done(r.result.value)));
} } };`);
  const html = await readFile(join(dir, 'panel.html'), 'utf8');
  await writeFile(join(dir, 'panel.html'), html.replace('<script src="panel.js"', '<script src="stand-in.js"></script>\n<script src="panel.js"'));

  const context = await chromium.launchPersistentContext('', { channel: 'chromium', args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`] });
  try {
    const app = await context.newPage();
    await app.goto(`${base}/app`);
    const panel = await context.newPage();
    await panel.goto(`chrome-extension://${id}/panel.html`);
    const tabId = await panel.evaluate(() => chrome.tabs.query({ url: 'http://127.0.0.1/*' }).then(([t]) => t.id));
    await panel.goto(`chrome-extension://${id}/panel.html?tab=${tabId}`);
    await panel.click('text=Record');
    await panel.locator('#status').filter({ hasText: 'Recording.' }).waitFor();
    await app.evaluate(() => fetch('/sse').then((r) => r.text()));
    const row = panel.locator('#streams tbody tr').first();
    await row.locator('td').nth(6).filter({ hasText: /^\d+ ms$/ }).waitFor();
    const cells = await row.locator('td').allTextContents();
    assert.deepEqual(cells.slice(0, 2), ['GET /sse', 'SSE']);
    assert.equal(cells[4], '5');
    assert.match(cells[5], /^\d+ ms$/);

    await row.click();
    assert.equal(await panel.locator('#detail h2').textContent(), `GET ${base}/sse: 5 chunks, 4 events`);
    assert.equal(await panel.locator('#detail tbody tr').count(), 5);
    assert.equal(await panel.locator('#detail tbody tr').nth(2).locator('td').last().textContent(), 'data: {"te');

    const download = panel.waitForEvent('download');
    await row.getByRole('button', { name: 'Save' }).click();
    const file = await download;
    assert.equal(file.suggestedFilename(), 'sse.tape.js');
    const text = await readFile(await file.path(), 'utf8');
    const [stream] = await app.evaluate(() => window.__casebookStreams.take());
    assert.equal(text, tape(stream));
  } finally {
    await context.close();
  }
});

test("in Chromium's own DevTools the Streams panel records a stream that starts as the page loads", async () => {
  const { freePort } = await import('./bidi.mjs');
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await mkdtemp(join(tmpdir(), 'stream-recorder-'));
  await cp('extensions/stream-recorder', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, key: der.toString('base64') }));
  const port = await freePort();
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, '--auto-open-devtools-for-tabs', `--remote-debugging-port=${port}`] });
  const sockets = [];
  const targets = async () => (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const until = async (find, what) => {
    for (let i = 0; i < 60; i++, await wait(100)) {
      const t = (await targets()).find(find);
      if (t) return t;
    }
    assert.fail(`no ${what}`);
  };
  // DevTools' own pages, driven over the DevTools protocol.
  const connect = async ({ webSocketDebuggerUrl }) => {
    const ws = new WebSocket(webSocketDebuggerUrl);
    sockets.push(ws);
    await new Promise((open) => (ws.onopen = open));
    let n = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
      const d = JSON.parse(e.data);
      pending.get(d.id)?.(d);
    };
    return (expression) =>
      new Promise((done) => {
        pending.set(++n, done);
        ws.send(JSON.stringify({ id: n, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
      }).then((d) => (d.result?.exceptionDetails ? assert.fail(JSON.stringify(d.result.exceptionDetails)) : d.result.result.value));
  };
  try {
    const app = await context.newPage();
    await app.goto(`${base}/feed`);
    const devtools = await connect(await until((t) => t.url.startsWith('devtools://') && t.title.includes('/feed'), 'DevTools window'));
    const shown = await devtools(`(async () => {
      const { InspectorView } = await import('./ui/legacy/legacy.js');
      const view = InspectorView.InspectorView.instance();
      const find = () => view.tabbedPane.tabIds().find((t) => t.startsWith('chrome-extension://${id}') && t.endsWith('Streams'));
      for (let i = 0; i < 60 && !find(); i++) await new Promise((r) => setTimeout(r, 100));
      const tab = find();
      if (tab) await view.showPanel(tab);
      return tab ?? view.tabbedPane.tabIds().join(', ');
    })()`);
    assert.equal(shown, `chrome-extension://${id}Streams`, 'DevTools has a Streams tab');
    const panel = await connect(await until((t) => t.url === `chrome-extension://${id}/panel.html`, 'panel'));
    await until((t) => t.type === 'page' && t.url === `${base}/feed`, 'app');
    await panel(`new Promise((done) => { const t = setInterval(() => document.getElementById('reload') && (clearInterval(t), done()), 50); })`);
    const loaded = app.waitForEvent('load');
    await panel(`document.getElementById('reload').click()`);
    await loaded;
    await app.waitForFunction(() => document.title === 'Feed loaded');
    const rows = await panel(`new Promise((done) => { const t = setInterval(() => { const r = document.querySelector('#streams tbody tr'); if (r && /ms$/.test(r.cells[6].textContent)) { clearInterval(t); done([...r.cells].map((c) => c.textContent)); } }, 100); setTimeout(() => done(null), 5000); })`);
    assert.ok(rows, 'the panel shows the stream');
    assert.deepEqual(rows.slice(0, 2), ['GET /sse', 'SSE']);
    assert.equal(rows[4], '5');
    near(Number.parseInt(rows[5], 10), 500, 'longest gap shown in the panel');
  } finally {
    for (const ws of sockets) ws.close();
    await context.close();
  }
});

test('the manifest asks for no permissions and names DevTools as its only page', async () => {
  const m = JSON.parse(await readFile('extensions/stream-recorder/manifest.json', 'utf8'));
  assert.equal(m.permissions, undefined);
  assert.equal(m.host_permissions, undefined);
  assert.equal(m.background, undefined);
  assert.equal(m.devtools_page, 'devtools.html');
  assert.deepEqual(m.browser_specific_settings.gecko.data_collection_permissions, { required: ['none'] });
  assert.ok(m.name.length <= 45 && m.description.length <= 132, `${m.name.length} ${m.description.length}`);
});
