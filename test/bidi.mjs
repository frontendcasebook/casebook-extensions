import { spawn } from 'node:child_process';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { firefox } from 'playwright';

export const freePort = () => new Promise((done) => {
  const s = createServer().listen(0, () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});

export async function launchFirefox({ prefs = {} } = {}) {
  const port = await freePort();
  const profile = await mkdtemp(join(tmpdir(), 'casebook-ff-'));
  await writeFile(join(profile, 'user.js'), Object.entries(prefs).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});\n`).join(''));
  const proc = spawn(firefox.executablePath(), ['--headless', '--remote-debugging-port', String(port), '--profile', profile, '--no-remote'], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: '1' } });
  await new Promise((ready, fail) => {
    let log = '';
    proc.stderr.on('data', (d) => (log += d) && /WebDriver BiDi listening/.test(log) && ready());
    proc.on('exit', () => fail(new Error(`Firefox exited: ${log}`)));
  });
  const ws = new WebSocket(`ws://127.0.0.1:${port}/session`);
  await new Promise((open, fail) => {
    ws.onopen = open;
    ws.onerror = () => fail(new Error('no BiDi socket'));
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (!pending.has(d.id)) return;
    const { ok, no } = pending.get(d.id);
    pending.delete(d.id);
    if (d.type === 'error') no(new Error(`${d.error}: ${d.message}`));
    else ok(d.result);
  };
  const send = (method, params = {}) => new Promise((ok, no) => {
    pending.set(++id, { ok, no });
    ws.send(JSON.stringify({ id, method, params }));
  });
  await send('session.new', { capabilities: {} });

  const tab = (context) => ({
    goto: (url) => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    eval: async (expression) => {
      const r = await send('script.evaluate', { expression, target: { context }, awaitPromise: true });
      if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
      return r.result.value;
    },
    async click(selector) {
      const [x, y] = JSON.parse(await this.eval(`(() => { const r = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect(); return JSON.stringify([Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)]); })()`));
      await send('input.performActions', { context, actions: [{ type: 'pointer', id: 'mouse', actions: [{ type: 'pointerMove', x, y }, { type: 'pointerDown', button: 0 }, { type: 'pointerUp', button: 0 }] }] });
    },
  });
  const { contexts } = await send('browsingContext.getTree');
  const first = contexts[0].context;
  await send('browsingContext.setViewport', { context: first, viewport: { width: 375, height: 700 } });
  return {
    ...tab(first),
    contexts: async () => (await send('browsingContext.getTree')).contexts,
    tabFor: tab,
    newTab: async () => tab((await send('browsingContext.create', { type: 'tab', background: true })).context),
    install: async (path) => (await send('webExtension.install', { extensionData: { type: 'path', path } })).extension,
    close: async () => {
      ws.close();
      proc.kill();
    },
  };
}
