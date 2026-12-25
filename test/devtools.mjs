import { createHash, generateKeyPairSync } from 'node:crypto';
import { cp, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { freePort } from './bidi.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Chromium with DevTools open on every tab, driven over the DevTools protocol.
export async function openDevTools(extension, { args = [], viewport } = {}) {
  const der = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'der' });
  const id = [...createHash('sha256').update(der).digest('hex').slice(0, 32)].map((c) => 'abcdefghijklmnop'[parseInt(c, 16)]).join('');
  const dir = await mkdtemp(join(tmpdir(), 'casebook-devtools-'));
  await cp(extension, dir, { recursive: true });
  const manifest = JSON.parse(await readFile(join(dir, 'manifest.json'), 'utf8'));
  await writeFile(join(dir, 'manifest.json'), JSON.stringify({ ...manifest, key: der.toString('base64') }));
  const port = await freePort();
  const context = await chromium.launchPersistentContext('', { channel: 'chromium', viewport, args: [`--disable-extensions-except=${dir}`, `--load-extension=${dir}`, '--auto-open-devtools-for-tabs', `--remote-debugging-port=${port}`, ...args] });
  const sockets = [];
  const target = async (find, what) => {
    for (let i = 0; i < 80; i++, await wait(100)) {
      const t = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(find);
      if (t) return t;
    }
    throw new Error(`No ${what}`);
  };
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
    const send = (method, params = {}) =>
      new Promise((done) => (pending.set(++n, done), ws.send(JSON.stringify({ id: n, method, params })))).then((d) => {
        if (d.error) throw new Error(d.error.message);
        return d.result;
      });
    const run = (expression) =>
      send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }).then((r) => {
        if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails));
        return r.result.value;
      });
    return { send, run };
  };
  return {
    context,
    id,
    target,
    connect,
    // Opens the extension's panel in the DevTools window of the page whose title includes `title`.
    async panel(title, name, { undock = false } = {}) {
      const devtools = await connect(await target((t) => t.url.startsWith('devtools://') && t.title.includes(title), 'DevTools window'));
      const tab = await devtools.run(`(async () => {
        const { InspectorView, DockController } = await import('./ui/legacy/legacy.js');
        if (${undock}) DockController.DockController.instance().setDockSide('undocked');
        const view = InspectorView.InspectorView.instance();
        const find = () => view.tabbedPane.tabIds().find((t) => t.startsWith('chrome-extension://${id}') && t.endsWith(${JSON.stringify(name)}));
        for (let i = 0; i < 60 && !find(); i++) await new Promise((r) => setTimeout(r, 100));
        const tab = find();
        if (tab) await view.showPanel(tab);
        return tab ?? null;
      })()`);
      if (!tab) throw new Error(`DevTools has no ${name} tab`);
      const panel = await connect(await target((t) => t.url === `chrome-extension://${id}/panel.html`, 'panel'));
      return { devtools, panel };
    },
    async close() {
      for (const ws of sockets) ws.close();
      await context.close();
    },
  };
}
