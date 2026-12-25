import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { createHash, generateKeyPairSync } from 'node:crypto';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { tape } from '../extensions/stream-recorder/tape.js';
import { openDevTools } from '../test/devtools.mjs';

const INK = '#2D2A3E';
const SAGE = '#7CA897';
const PAPER = '#FAFAF8';
const DEMO = (body) => `<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;padding:20px;font:17px/1.45 system-ui,sans-serif;color:${INK}}h2{margin:0 0 12px}ul{list-style:none;margin:0;padding:0}li{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #ddd}</style>${body}`;

const FORM = (css, body) => DEMO(`<style>label{display:block;margin:12px 0 4px}input[type=text]{width:100%;box-sizing:border-box;padding:8px;font:inherit}.row{display:flex;gap:10px;margin-top:16px}button{font:inherit;padding:10px 16px}${css}</style>${body}`);

const SHOTS = {
  'overflow-detective': [
    ['1-culprit', 'One click outlines what makes the page scroll sideways, and says why: here, an email with no place to break, in a row that won’t shrink.',
      DEMO('<h2>Team</h2><ul><li><b>Ann Lee</b><span>ann@example.com</span></li><li><b>Maria-Fernanda</b><span>mariafernanda.castellanosvillanueva@platformreliability.example.co.uk</span></li><li><b>Sam Ito</b><span>sam@example.com</span></li></ul>')],
    ['2-cut-text', 'It lists the boxes that cut text off with overflow: hidden. Click the button again to clear every outline.',
      DEMO('<h2>Orders</h2><ul><li><b>#1042</b><span style="width:150px;overflow:hidden;white-space:nowrap">Waiting for the warehouse to confirm the delivery slot</span></li><li><b>#1043</b><span>Shipped</span></li></ul>')],
    ['3-clean', 'No sideways scroll? It says so, at the width you are looking at. Nothing leaves the page: it runs only when you click it.',
      DEMO('<h2>Settings</h2><p>Text that wraps the way text should, at any width.</p><ul><li><b>Theme</b><span>Light</span></li><li><b>Language</b><span>English</span></li></ul>')],
  ],
  'focus-trail': [
    ['1-jump', 'One click focuses every tab stop on the page, the way Tab would. Here the buttons are laid out backwards, so Tab goes from Pay now to Back, against the reading order.',
      FORM('.row{flex-direction:row-reverse;justify-content:flex-end}', '<h2>Checkout</h2><label for="n">Name on card</label><input type="text" id="n" value="Ann Lee"><div class="row"><button>Pay now</button><button>Back</button></div>')],
    ['2-ring', 'It flags each stop that shows nothing when it has focus: outline: none with nothing in its place, or a checkbox hidden from view. Click again to clear it.',
      FORM('.save{outline:none}.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}', '<h2>Profile</h2><label for="e">Email</label><input type="text" id="e" value="ann@example.com"><label><input type="checkbox" class="sr"> Send me the newsletter</label><div class="row"><button class="save">Save</button></div>')],
    ['3-clean', 'When focus follows the layout and every stop shows a ring, it says so. It runs only when you click it, and sends nothing anywhere.',
      FORM('', '<h2>Sign up</h2><label for="u">Email</label><input type="text" id="u" value="sam@example.com"><div class="row"><button>Create account</button></div>')],
  ],
};

const TEAM = `<!doctype html><meta name="viewport" content="width=device-width"><title>Team</title><style>body{margin:0;padding:20px;font:17px/1.45 system-ui,sans-serif;color:${INK}}header{display:flex;justify-content:space-between;align-items:baseline}h2{margin:0 0 12px}.open{font-size:14px;background:#EEF3F0;border-radius:99px;padding:2px 10px}ul{list-style:none;margin:0;padding:0}li{display:flex;gap:12px;align-items:center;padding:12px 0;border-bottom:1px solid #ddd}i{flex:none;width:40px;height:40px;border-radius:50%;background:${SAGE}}li div{display:flex;flex-direction:column}small{color:#555}em{margin-left:auto;font-size:14px;font-style:normal}</style>
<body aria-busy="true"><header><h2>Team</h2><span class="open"></span></header><ul></ul>
<script>fetch('/api/team').then((r) => r.json()).then(({ open, members }) => {
  document.querySelector('.open').textContent = open + ' open invites';
  for (const m of members) {
    const li = document.createElement('li');
    li.innerHTML = '<i></i><div><b></b><small></small></div><em></em>';
    li.querySelector('b').textContent = m.name;
    li.querySelector('small').textContent = m.email;
    li.querySelector('em').textContent = m.role;
    document.querySelector('ul').append(li);
  }
  document.body.removeAttribute('aria-busy');
});</script>`;
const API = { open: 3, members: [{ name: 'Ann Lee', email: 'ann@example.com', role: 'Designer' }, { name: 'Sam Ito', email: 'sam@example.com', role: 'Engineer' }, { name: 'Priya Nair', email: 'priya@example.com', role: 'Manager' }, { name: 'Tomás Ruiz', email: 'tomas@example.com', role: 'Support' }, { name: 'Mei Chen', email: 'mei@example.com', role: 'Engineer' }, { name: 'Jonas Berg', email: 'jonas@example.com', role: 'Sales' }] };

// Real captures: the built extension in Chromium on a demo page, and its own popup.
async function worstCaseCaptures() {
  const server = createServer((req, res) => (req.url === '/api/team' ? res.setHeader('content-type', 'application/json').end(JSON.stringify(API)) : res.setHeader('content-type', 'text/html').end(TEAM))).listen(0);
  const base = 'http://app.example.com';
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await mkdtemp(join(tmpdir(), 'worst-case-shots-'));
  await cp('extensions/worst-case', dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, host_permissions: ['<all_urls>'], key: der.toString('base64') }));
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport: { width: 390, height: 700 }, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, `--host-resolver-rules=MAP app.example.com:80 127.0.0.1:${server.address().port}`] });
  const app = await context.newPage();
  const ready = () => app.waitForFunction(() => !document.body.hasAttribute('aria-busy'));
  await app.goto(`${base}/team`);
  await ready();
  const ext = await context.newPage();
  await ext.goto(`chrome-extension://${id}/popup.html`);
  const tabId = await ext.evaluate(() => chrome.tabs.query({ url: 'http://app.example.com/*' }).then(([t]) => t.id));
  const popup = async () => {
    const p = await context.newPage();
    await p.setViewportSize({ width: 352, height: 420 });
    await p.goto(`chrome-extension://${id}/popup.html?tab=${tabId}`);
    await p.locator('#status:not(:empty)').waitFor();
    return p;
  };
  const shot = async (page) => `data:image/png;base64,${(await (page === app ? app.screenshot() : page.locator('body').screenshot())).toString('base64')}`;
  const toggle = async (p) => {
    const reloaded = app.waitForEvent('load');
    await p.click('#go');
    await reloaded;
    await ready();
  };
  const out = {};
  let p = await popup();
  await p.selectOption('#variant', 'No spaces');
  out.off = { app: await shot(app), popup: await shot(p) };
  await toggle(p);
  p = await popup();
  out.on = { app: await shot(app), popup: await shot(p) };
  await toggle(p);
  p = await popup();
  await p.selectOption('#variant', 'Not Latin, with emoji');
  await toggle(p);
  p = await popup();
  out.emoji = { app: await shot(app), popup: await shot(p) };
  await context.close();
  server.close();
  return out;
}

const CHAT = `<!doctype html><title>Assistant</title><style>body{margin:0;padding:18px 28px;font:16px/1.5 system-ui,sans-serif;color:${INK};background:#fff}p{margin:0 0 10px;max-width:60em}.me{background:#EEF3F0;border-radius:12px;padding:8px 12px;display:inline-block}b{display:block;font-size:13px;color:#555}</style>
<p class="me">Summarise the release notes in three lines.</p><b>Assistant</b><p id="reply"></p>
<script>
const reply = document.getElementById('reply');
fetch('/api/usage', { method: 'POST' }).then((r) => r.text());
fetch('/api/chat', { method: 'POST' }).then(async (r) => {
  const read = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { done, value } = await read.read();
    if (done) break;
    buf += value;
    for (const block of buf.split('\\n\\n').slice(0, -1)) {
      const e = JSON.parse(block.replace(/^data: /, ''));
      if (e.type === 'TEXT_MESSAGE_CONTENT') reply.textContent += e.delta;
    }
    buf = buf.split('\\n\\n').pop();
  }
  document.title = 'Done';
});
</script>`;
const WORDS = ['Search ', 'is ', 'faster ', 'on ', 'large ', 'projects. ', 'Exports ', 'keep ', 'your ', 'column ', 'order. ', 'Dark ', 'mode ', 'follows ', 'the ', 'system.'];
const CHAT_EVENTS = [[0, { type: 'RUN_STARTED', threadId: 't1', runId: 'r1' }], [180, { type: 'TEXT_MESSAGE_START', messageId: 'm1', role: 'assistant' }],
  ...WORDS.map((delta, i) => [420 + i * 70 + (i >= 6 ? 1400 : 0), { type: 'TEXT_MESSAGE_CONTENT', messageId: 'm1', delta }]),
  [2950, { type: 'TEXT_MESSAGE_END', messageId: 'm1' }], [3000, { type: 'RUN_FINISHED', threadId: 't1', runId: 'r1' }]];

// Real captures: Chromium's own DevTools with the Streams panel, driven over the DevTools protocol.
async function streamRecorderCaptures() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const server = createServer(async (req, res) => {
    if (req.url === '/api/chat' || req.url === '/api/usage') {
      res.writeHead(200, { 'content-type': req.url === '/api/chat' ? 'text/event-stream' : 'application/x-ndjson' });
      const script = req.url === '/api/chat' ? CHAT_EVENTS.map(([t, e]) => [t, `data: ${JSON.stringify(e)}\n\n`]) : [[0, '{"tokens":0}\n'], [900, '{"tokens":412}\n']];
      let at = 0;
      for (const [t, text] of script) {
        await wait(t - at);
        at = t;
        res.write(text);
      }
      return res.end();
    }
    res.setHeader('content-type', 'text/html').end(CHAT);
  }).listen(0);
  const base = `http://app.example.com`;
  const browser = await openDevTools('extensions/stream-recorder', { viewport: { width: 1184, height: 230 }, args: [`--host-resolver-rules=MAP app.example.com:80 127.0.0.1:${server.address().port}`] });
  const app = await browser.context.newPage();
  await app.goto(`${base}/chat`);
  const { devtools, panel } = await browser.panel('/chat', 'Streams', { undock: true });
  await devtools.send('Emulation.setDeviceMetricsOverride', { width: 1184, height: 430, deviceScaleFactor: 1, mobile: false });
  await panel.run(`new Promise((done) => { const t = setInterval(() => document.getElementById('reload') && (clearInterval(t), done()), 50); })`);
  await panel.run(`document.getElementById('reload').click()`);
  await app.waitForFunction(() => document.title === 'Done', null, { timeout: 15000 });
  await wait(1200);
  const shot = async () => `data:image/png;base64,${(await devtools.send('Page.captureScreenshot', { format: 'png' })).data}`;
  const out = { app: `data:image/png;base64,${(await app.screenshot()).toString('base64')}`, list: await shot() };
  await panel.run(`[...document.querySelectorAll('#streams tbody tr')].find((tr) => tr.cells[1].textContent === 'SSE').click()`);
  await wait(300);
  await panel.run(`document.getElementById('detail').scrollIntoView({ block: 'start' })`);
  out.chunks = await shot();
  const chat = (await app.evaluate(() => window.__casebookStreams.take())).find((s) => s.url.endsWith('/api/chat'));
  out.tape = tape(chat);
  await browser.close();
  server.close();
  return out;
}

const ORDERS = `<!doctype html><title>Orders</title><style>body{margin:0;padding:22px 28px;font:16px/1.5 system-ui,sans-serif;color:${INK};background:#fff}h1{font-size:22px;margin:0 0 10px}button{font:inherit;padding:6px 14px;border-radius:8px;border:2px solid ${INK};background:#EEF3F0}p{color:#555}</style>
<h1>Your orders</h1><button id="load">Load orders</button><p id="list">Nothing loaded yet.</p>
<script>document.getElementById('load').onclick = () => setTimeout(() => { const orders = undefined; document.getElementById('list').textContent = orders.map((o) => o.id).join(', '); });</script>`;

async function consoleCoachCaptures() {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const server = createServer((req, res) => res.setHeader('content-type', 'text/html').end(ORDERS)).listen(0);
  const browser = await openDevTools('extensions/console-coach', { viewport: { width: 1184, height: 230 }, args: [`--host-resolver-rules=MAP shop.example.com:80 127.0.0.1:${server.address().port}`] });
  const app = await browser.context.newPage();
  await app.goto('http://shop.example.com/orders');
  const { devtools, panel } = await browser.panel('/orders', 'Coach', { undock: true });
  await devtools.send('Emulation.setDeviceMetricsOverride', { width: 1184, height: 430, deviceScaleFactor: 1, mobile: false });
  await panel.run(`new Promise((done) => { const t = setInterval(() => document.getElementById('status').textContent.startsWith('Watching') && (clearInterval(t), done()), 50); })`);
  await app.click('#load');
  await panel.run(`new Promise((done) => { const t = setInterval(() => { const b = document.querySelector('#errors button'); if (b) { clearInterval(t); b.click(); done(); } }, 50); })`);
  const fill = (answers) => panel.run(`for (const [id, text] of Object.entries(${JSON.stringify(answers)})) document.getElementById(id).value = text;`);
  await fill({ repeat: 'Open Your orders and press Load orders.', where: 'orders.js line 3, the click handler, my own code.', guess: 'I think orders is undefined because the list has not loaded when I map it.' });
  await panel.run(`document.getElementById('guess').focus()`);
  await wait(300);
  const shot = async () => `data:image/png;base64,${(await devtools.send('Page.captureScreenshot', { format: 'png' })).data}`;
  const out = { app: `data:image/png;base64,${(await app.screenshot()).toString('base64')}`, ask: await shot() };
  await fill({ test: 'Log orders just before the map, then press Load orders again.' });
  await panel.run(`document.querySelector('#questions [type=submit]').click(); document.activeElement.blur()`);
  await panel.run(`document.getElementById('how').scrollIntoView({ block: 'start' })`);
  await wait(300);
  out.hint = await shot();
  await panel.run(`document.getElementById('paste').value = "Uncaught TypeError: can't access property \\"map\\", orders is undefined"; document.getElementById('use').click()`);
  await fill({ repeat: 'Same steps, in Firefox.', where: 'orders.js line 3.', guess: 'The same bug: orders is undefined before it loads.', test: 'Log orders before the map.' });
  await panel.run(`document.querySelector('#questions [type=submit]').click(); document.activeElement.blur()`);
  await panel.run(`document.getElementById('how').scrollIntoView({ block: 'start' })`);
  await wait(300);
  out.firefox = await shot();
  await browser.close();
  server.close();
  return out;
}

const escapeHtml = (text) => text.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const desktop = (top, bottom) => ({ wide: `<div style="width:1184px;border:2px solid ${INK};border-radius:14px;overflow:hidden;background:#fff"><img src="${top}" style="display:block;width:1184px;height:230px">${bottom}</div>` });
const devtoolsImage = (src) => `<img src="${src}" style="display:block;width:1184px;height:430px;border-top:2px solid ${INK}">`;
const codeBlock = (text) => `<pre style="margin:0;height:430px;box-sizing:border-box;padding:16px 20px;border-top:2px solid ${INK};background:#1E1C2A;color:#E9E6F2;font:13px/1.5 ui-monospace,monospace;overflow:hidden;white-space:pre-wrap">${escapeHtml(text)}</pre>`;

const phoneImage = (src, popup, top = 56) => `<div style="position:relative;flex:none;width:394px;height:704px"><img src="${src}" style="width:390px;height:700px;border:2px solid ${INK};border-radius:28px;display:block"><img src="${popup}" style="position:absolute;top:${top}px;left:250px;width:352px;border:1px solid #ccc;border-radius:12px;box-shadow:0 12px 40px rgba(45,42,62,.25);background:#fff"></div>`;

const DETECTORS = { 'overflow-detective': 'detector.js', 'focus-trail': 'trail.js' };
const browser = await chromium.launch();
const captures = await worstCaseCaptures();
SHOTS['worst-case'] = [
  ['1-pick', 'Pick worst-case data for the site you are on. Nothing changes until you turn it on, and it asks for that one site only.', phoneImage(captures.off.app, captures.off.popup)],
  ['2-broken', 'It reloads the tab with every JSON response rewritten, here as 80-character tokens with no spaces, and the layout breaks where real data would break it.', phoneImage(captures.on.app, captures.on.popup, 400)],
  ['3-emoji', 'Thirteen kinds of worst-case data, from empty lists to 12-digit numbers, Arabic and emoji. Turn it off and the real data comes back.', phoneImage(captures.emoji.app, captures.emoji.popup, 400)],
];
const streams = await streamRecorderCaptures();
SHOTS['stream-recorder'] = [
  ['1-list', 'Every streamed response with its timing: headers, first chunk, chunks, longest gap and total. Gaps of a second or more are red.', desktop(streams.app, devtoolsImage(streams.list))],
  ['2-chunks', 'Click a row to see each chunk: when it arrived, the gap before it, its size and its text. Here the reply stalls for 1.4 seconds mid-sentence.', desktop(streams.app, devtoolsImage(streams.chunks))],
  ['3-tape', 'Save turns the recording into an agent-tape script, each event with its time, so the same stream replays in your tests.', desktop(streams.app, codeBlock(streams.tape))],
];
const coach = await consoleCoachCaptures();
SHOTS['console-coach'] = [
  ['1-ask', 'Pick an error from the page, or paste one from the Console. Before any hint, it asks how to repeat it, where it is, your guess and one test.', desktop(coach.app, devtoolsImage(coach.ask))],
  ['2-hint', 'Then it shows what the message means, what to check in DevTools, and the Casebook case that explains it. It all ships in the extension.', desktop(coach.app, devtoolsImage(coach.hint))],
  ['3-browsers', 'It knows how Chrome, Firefox and Safari each word an error, so a message pasted from Firefox finds the same case. Your answers become a summary to paste when you ask for help.', desktop(coach.app, devtoolsImage(coach.firefox))],
];
for (const [name, shots] of Object.entries(SHOTS)) {
  const out = `store/${name}`;
  await mkdir(out, { recursive: true });
  const { name: title } = JSON.parse(await readFile(`extensions/${name}/manifest.json`, 'utf8'));
  const icon = await readFile(`extensions/${name}/icon.svg`, 'utf8');
  const detector = DETECTORS[name] && (await readFile(`extensions/${name}/${DETECTORS[name]}`, 'utf8'));
  for (const [file, caption, demo] of shots) {
    for (const [w, h, suffix] of [[1280, 800, ''], [800, 500, '-800x500']]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: w / 1280 });
      if (demo.wide) {
        await page.setContent(`<body style="margin:0;width:1280px;height:800px;background:${PAPER};color:${INK};font-family:system-ui,sans-serif;padding:24px 48px;box-sizing:border-box">
          <div style="display:flex;gap:20px;align-items:center;margin-bottom:20px"><div style="width:64px;height:64px;flex:none">${icon.replace('<svg ', '<svg width="64" height="64" ')}</div>
          <div><h1 style="font-size:30px;line-height:1.1;margin:0 0 6px">${title}</h1><p style="font-size:19px;line-height:1.35;margin:0">${caption}</p></div></div>${demo.wide}</body>`);
        await page.screenshot({ path: `${out}/screenshot-${file}${suffix}.png` });
        await page.close();
        continue;
      }
      await page.setContent(`<body style="margin:0;width:1280px;height:800px;background:${PAPER};color:${INK};font-family:system-ui,sans-serif;display:flex;align-items:center;gap:72px;padding:0 88px;box-sizing:border-box">
        ${detector ? `<iframe srcdoc="${demo.replaceAll('"', '&quot;')}" style="width:390px;height:700px;flex:none;border:2px solid ${INK};border-radius:28px;background:#fff"></iframe>` : demo}
        <div${detector ? '' : ' style="margin-left:180px"'}><div style="width:88px;height:88px">${icon.replace('<svg ', '<svg width="88" height="88" ')}</div>
        <h1 style="font-size:52px;line-height:1.1;margin:24px 0 20px">${title}</h1>
        <p style="font-size:28px;line-height:1.4;margin:0;max-width:600px">${caption}</p></div></body>`);
      if (detector) {
        const frame = page.frames()[1];
        await frame.waitForLoadState();
        await frame.evaluate(detector);
      }
      await page.screenshot({ path: `${out}/screenshot-${file}${suffix}.png` });
      await page.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 440, height: 280 } });
  await page.setContent(`<body style="margin:0;width:440px;height:280px;background:${SAGE};display:flex;align-items:center;gap:24px;padding:0 40px;box-sizing:border-box;font-family:system-ui,sans-serif"><div style="width:112px;height:112px;flex:none">${icon.replace('<svg ', '<svg width="112" height="112" ')}</div><b style="font-size:34px;line-height:1.15;color:${INK}">${title}</b></body>`);
  await page.screenshot({ path: `${out}/promo-440x280.png` });
  await page.setViewportSize({ width: 300, height: 300 });
  await page.setContent(`<body style="margin:0">${icon.replace('<svg ', '<svg width="300" height="300" ')}</body>`);
  await page.screenshot({ path: `${out}/logo-300x300.png`, omitBackground: true });
  await page.close();
}
await browser.close();
