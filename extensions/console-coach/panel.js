import { coach, summary } from './coach.js';

const $ = (id) => document.getElementById(id);
if (chrome.devtools.panels.themeName === 'dark') document.documentElement.classList.add('dark');

const catcher = await (await fetch('catcher.js')).text();
const run = (expression) =>
  new Promise((done, fail) =>
    chrome.devtools.inspectedWindow.eval(expression, (result, error) => (error ? fail(new Error(error.value ?? error.description ?? 'The page refused the script.')) : done(result))),
  );
const status = (text) => ($('status').textContent = text);
const WATCHING = 'Watching for uncaught errors. Pick one, or paste a message the browser printed itself, like a CORS or Content Security Policy block.';

let errors = [];
let picked = null;

function render() {
  $('none').hidden = errors.length > 0;
  $('errors').replaceChildren(
    ...errors.map((e) => {
      const button = Object.assign(document.createElement('button'), { type: 'button', textContent: e.text });
      button.setAttribute('aria-pressed', String(picked === e));
      if (e.count > 1) button.append(Object.assign(document.createElement('span'), { className: 'count', textContent: ` · ${e.count.toLocaleString()} times` }));
      button.addEventListener('click', () => pick(e));
      const li = document.createElement('li');
      li.append(button);
      return li;
    }),
  );
}

function pick(e) {
  picked = e;
  $('coach').hidden = false;
  $('hint').hidden = true;
  $('questions').reset();
  $('error').textContent = e.text;
  $('stack').textContent = e.stack;
  $('stack-box').hidden = !e.stack;
  render();
  $('repeat').focus();
}

$('questions').addEventListener('submit', (event) => {
  event.preventDefault();
  const answers = Object.fromEntries(new FormData(event.target));
  const hint = coach(picked.text);
  $('how').textContent = hint.how;
  $('concept').textContent = hint.concept;
  $('check').replaceChildren(...hint.check.map((text) => Object.assign(document.createElement('li'), { textContent: text })));
  $('also-box').hidden = !hint.also.length;
  $('also').replaceChildren(...hint.also.map(({ browser, text }) => Object.assign(document.createElement('li'), { textContent: `${browser}: ${text}` })));
  Object.assign($('case'), { href: hint.url, textContent: hint.title });
  $('summary').value = summary(picked.text, answers, hint);
  $('hint').hidden = false;
  $('how').scrollIntoView({ block: 'nearest' });
});

$('copy').addEventListener('click', async () => {
  const box = $('summary');
  try {
    await navigator.clipboard.writeText(box.value);
  } catch {
    box.select();
    if (!document.execCommand('copy')) return status('Copying was blocked: select the text and copy it.');
  }
  status('Copied. Paste it with your question.');
});

$('use').addEventListener('click', () => {
  const text = $('paste').value.trim();
  if (!text) return status('Paste a message from the Console first.');
  pick({ kind: 'pasted', text, stack: '', count: 1 });
});

$('reload').addEventListener('click', () => {
  chrome.devtools.inspectedWindow.reload({ injectedScript: catcher });
  status('Reloading. Errors thrown while it loads show here too.');
});

$('clear').addEventListener('click', () => {
  errors = [];
  picked = null;
  $('coach').hidden = true;
  render();
});

async function poll() {
  try {
    const found = await run('window.__casebookErrors ? window.__casebookErrors.take() : null');
    if (found === null) {
      await run(catcher);
      return status('The page loaded again, and the panel is watching it. To catch errors while it loads, press Reload and watch.');
    }
    if (!found.length) return;
    for (const e of found) {
      const same = errors.find((x) => x.text === e.text);
      if (same) same.count += e.count;
      else errors.push(e);
    }
    render();
  } catch (e) {
    status(`This page can't be watched: ${e.message}`);
  }
}

try {
  await run(catcher);
  status(WATCHING);
} catch (e) {
  status(`This page can't be watched: ${e.message}`);
}
render();
setInterval(poll, 500);
