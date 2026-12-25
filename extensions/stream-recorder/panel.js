import { measure, path, tape } from './tape.js';

const $ = (id) => document.getElementById(id);
const ms = (n) => (n == null ? '–' : `${n} ms`);
const SLOW = 1000;
if (chrome.devtools.panels.themeName === 'dark') document.documentElement.classList.add('dark');

const recorder = await (await fetch('recorder.js')).text();
const run = (expression) =>
  new Promise((done, fail) =>
    chrome.devtools.inspectedWindow.eval(expression, (result, error) => (error ? fail(new Error(error.value ?? error.description ?? 'The page refused the script.')) : done(result))),
  );

let streams = [];
let picked = null;
let timer = null;
let recording = false;

const cell = (text, className) => Object.assign(document.createElement('td'), { textContent: text, className: className ?? '' });

function save(stream) {
  const name = (new URL(stream.url, 'http://x').pathname.split('/').filter(Boolean).pop() ?? 'stream').replace(/[^\w.-]/g, '-');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([tape(stream)], { type: 'text/javascript' })), download: `${name}.tape.js` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function render() {
  $('streams').hidden = !streams.length;
  $('empty').hidden = streams.length > 0 || !recording;
  const rows = streams.map((s) => {
    const m = measure(s);
    const tr = document.createElement('tr');
    tr.setAttribute('aria-selected', String(s.id === picked));
    const request = cell(`${s.method} ${new URL(s.url).pathname}`, 'url');
    request.title = path(s.url);
    tr.append(request, cell(s.kind === 'eventsource' ? 'EventSource' : s.kind === 'sse' ? 'SSE' : s.kind === 'lines' ? 'NDJSON' : 'Text'), cell(ms(m.headers), 'num'), cell(ms(m.first), `num${m.first >= SLOW ? ' long' : ''}`), cell(String(m.count), 'num'), cell(ms(m.gap), `num${m.gap >= SLOW ? ' long' : ''}`), cell(s.end == null ? (s.error ?? 'open') : ms(m.total), 'num'));
    const button = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Save', disabled: !s.events.length, title: 'Save these events as an agent-tape script' });
    button.addEventListener('click', (e) => (e.stopPropagation(), save(s)));
    const td = document.createElement('td');
    td.append(button);
    tr.append(td);
    tr.addEventListener('click', () => ((picked = s.id), render()));
    return tr;
  });
  $('streams').tBodies[0].replaceChildren(...rows);

  const s = streams.find((x) => x.id === picked);
  $('detail').hidden = !s;
  if (!s) return;
  $('detail').querySelector('h2').textContent = `${s.method} ${path(s.url)}: ${s.chunks.length} chunks, ${s.events.length} events`;
  $('detail').querySelector('tbody').replaceChildren(
    ...s.chunks.map((c, i) => {
      const gap = i ? c.t - s.chunks[i - 1].t : c.t;
      const tr = document.createElement('tr');
      tr.append(cell(String(i + 1), 'num'), cell(ms(c.t), 'num'), cell(ms(gap), `num${gap >= SLOW ? ' long' : ''}`), cell(String(c.bytes), 'num'), cell(c.text.trimEnd(), 'text'));
      return tr;
    }),
  );
}

async function poll() {
  const next = await run('window.__casebookStreams ? window.__casebookStreams.take() : null').catch(() => null);
  if (next) streams = next;
  else if (recording) $('status').textContent = 'Stopped: the page loaded again. Press Record, or Reload and record to catch streams that start on load.';
  render();
}

function start(status) {
  recording = true;
  $('status').textContent = status;
  clearInterval(timer);
  timer = setInterval(poll, 500);
}

$('record').addEventListener('click', async () => {
  try {
    await run(recorder);
    start('Recording. Make the page stream now. Click a row to see its chunks.');
    poll();
  } catch (e) {
    $('status').textContent = `Can't record this page: ${e.message}`;
  }
});
$('reload').addEventListener('click', () => {
  streams = [];
  picked = null;
  chrome.devtools.inspectedWindow.reload({ injectedScript: recorder });
  start('Recording from the reload. Click a row to see its chunks.');
});
$('clear').addEventListener('click', async () => {
  await run('window.__casebookStreams && window.__casebookStreams.clear()').catch(() => {});
  streams = [];
  picked = null;
  render();
});
