import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { firefox } from 'playwright';

const freePort = () => new Promise((done) => {
  const s = createServer().listen(0, () => {
    const { port } = s.address();
    s.close(() => done(port));
  });
});

export async function launchFirefox() {
  const port = await freePort();
  const profile = await mkdtemp(join(tmpdir(), 'casebook-ff-'));
  const proc = spawn(firefox.executablePath(), ['--headless', '--remote-debugging-port', String(port), '--profile', profile, '--no-remote'], { stdio: ['ignore', 'ignore', 'pipe'] });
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
  const { contexts } = await send('browsingContext.getTree');
  const context = contexts[0].context;
  await send('browsingContext.setViewport', { context, viewport: { width: 375, height: 700 } });
  return {
    install: async (path) => (await send('webExtension.install', { extensionData: { type: 'path', path } })).extension,
    goto: (url) => send('browsingContext.navigate', { context, url, wait: 'complete' }),
    eval: async (expression) => {
      const r = await send('script.evaluate', { expression, target: { context }, awaitPromise: true });
      if (r.type === 'exception') throw new Error(r.exceptionDetails.text);
      return r.result.value;
    },
    close: async () => {
      ws.close();
      proc.kill();
    },
  };
}
