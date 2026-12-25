(() => {
  if (window.__casebookStreams) return 'Already recording';
  const STREAMING = /event-stream|ndjson|jsonl|json-seq|text\/plain/i;
  const now = () => Math.round(performance.now());
  let streams = [];
  let next = 0;

  const sseEvent = (block) => {
    let name = 'message';
    const data = [];
    for (const line of block.split(/\r?\n/)) {
      if (line.startsWith('event:')) name = line.slice(6).trim();
      else if (line.startsWith('data:')) data.push(line.slice(5).replace(/^ /, ''));
    }
    return data.length ? { name, data: data.join('\n') } : null;
  };
  const split = (s, text, t, end) => {
    s.buffer += text;
    const parts = s.buffer.split(s.kind === 'sse' ? /\r?\n\r?\n/ : /\r?\n/);
    s.buffer = end ? '' : parts.pop();
    for (const part of parts) {
      if (!part.trim()) continue;
      const e = s.kind === 'sse' ? sseEvent(part) : { name: 'line', data: part };
      if (e) s.events.push({ t, ...e });
    }
  };

  const realFetch = window.fetch;
  window.fetch = async function (input, init) {
    const t0 = now();
    const res = await realFetch.apply(this, arguments);
    const type = res.headers.get('content-type') ?? '';
    if (!res.body || !STREAMING.test(type)) return res;
    const kind = /event-stream/i.test(type) ? 'sse' : /text\/plain/i.test(type) ? 'text' : 'lines';
    const s = { id: ++next, url: res.url, method: String(init?.method ?? input?.method ?? 'GET').toUpperCase(), type, kind, start: t0, headers: now() - t0, chunks: [], events: [], buffer: '', end: null, error: null };
    streams.push(s);
    const decoder = new TextDecoder();
    // Chunks are seen as the page reads them, so cancel and backpressure behave as before.
    const body = res.body.pipeThrough(new TransformStream({
      transform(chunk, out) {
        const t = now() - t0;
        const text = decoder.decode(chunk, { stream: true });
        s.chunks.push({ t, bytes: chunk.byteLength, text: text.slice(0, 200) });
        if (kind === 'text') s.events.push({ t, name: 'text', data: text });
        else split(s, text, t, false);
        out.enqueue(chunk);
      },
      flush() {
        s.end = now() - t0;
        if (kind !== 'text') split(s, decoder.decode(), s.end, true);
      },
    }));
    const out = new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
    return Object.defineProperties(out, { url: { value: res.url }, redirected: { value: res.redirected } });
  };

  const RealEventSource = window.EventSource;
  if (RealEventSource) {
    window.EventSource = class extends RealEventSource {
      constructor(url, init) {
        super(url, init);
        const t0 = now();
        const s = { id: ++next, url: this.url, method: 'GET', type: 'text/event-stream', kind: 'eventsource', start: t0, headers: null, chunks: [], events: [], end: null, error: null };
        streams.push(s);
        const listen = RealEventSource.prototype.addEventListener.bind(this);
        const watched = new Set();
        const watch = (name) => {
          if (watched.has(name)) return;
          watched.add(name);
          listen(name, (e) => {
            const t = now() - t0;
            s.chunks.push({ t, bytes: new Blob([e.data]).size, text: String(e.data).slice(0, 200) });
            s.events.push({ t, name, data: e.data });
          });
        };
        watch('message');
        listen('open', () => (s.headers ??= now() - t0));
        listen('error', () => (s.error = this.readyState === 2 ? 'closed' : 'reconnecting'));
        this.addEventListener = (name, ...rest) => {
          if (name !== 'open' && name !== 'error') watch(name);
          return listen(name, ...rest);
        };
      }
    };
  }

  // ponytail: the panel polls the whole list; send only changes if long sessions get slow.
  window.__casebookStreams = {
    take: () => streams.map(({ buffer, ...s }) => s),
    clear: () => (streams = []),
  };
  return 'Recording';
})();
