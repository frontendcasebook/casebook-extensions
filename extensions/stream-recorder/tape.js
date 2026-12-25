const AG_UI = /^[A-Z][A-Z_]*$/;

const parse = (data) => {
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
};

// Events that already follow AG-UI keep their shape; anything else becomes AG-UI's RAW event.
export function toEvent(stream, { name, data }) {
  const value = parse(data);
  if (value && typeof value === 'object' && !Array.isArray(value) && AG_UI.test(value.type ?? '')) return value;
  const event = ['message', 'line', 'text'].includes(name) ? value : { event: name, data: value };
  return { type: 'RAW', event, source: path(stream.url) };
}

export const path = (url) => {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return String(url);
  }
};

export function tape(stream) {
  const lines = stream.events.map((e) => `      ${JSON.stringify([e.t, toEvent(stream, e)])},`);
  return `// Recorded by Stream Recorder: ${stream.method} ${path(stream.url)}\n// Milliseconds from the request, then the event, as agent-tape plays them.\nexport default {\n  agent: {\n    start: [\n${lines.join('\n')}\n    ],\n  },\n};\n`;
}

export function measure({ chunks, headers, end }) {
  const times = chunks.map((c) => c.t);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  return {
    headers,
    first: times[0] ?? null,
    count: chunks.length,
    gap: gaps.length ? Math.max(...gaps) : null,
    total: end ?? times.at(-1) ?? null,
  };
}
