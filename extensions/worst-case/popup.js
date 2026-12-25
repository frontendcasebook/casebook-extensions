const KEY = 'casebook-worst-case';
const $ = (id) => document.getElementById(id);
const variants = await (await fetch('variants.json')).json();
const asked = Number(new URLSearchParams(location.search).get('tab'));
const tab = asked ? await chrome.tabs.get(asked) : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
const url = /^https?:/.test(tab?.url ?? '') ? new URL(tab.url) : null;
const origin = url?.origin ?? null;
// Firefox match patterns can't hold a port.
const site = url && { origins: [`${url.protocol}//${url.hostname}/*`] };
const scriptId = url && `worst-case ${url.hostname}`;

const inPage = (func, args = []) => chrome.scripting.executeScript({ target: { tabId: tab.id }, world: 'MAIN', func, args }).then(([r]) => r.result);
const held = Boolean(origin) && (await chrome.permissions.contains(site));
const current = held ? await inPage((key) => sessionStorage.getItem(key), [KEY]) : null;

for (const { name } of variants) $('variant').append(new Option(name, name, false, name === current));
const describe = () => ($('about').textContent = variants.find((v) => v.name === $('variant').value).about);
$('variant').addEventListener('change', describe);
describe();

if (!origin) $('status').textContent = "Worst Case Switch can't run on this page. Open a website served over http or https.";
else {
  $('status').textContent = current ? `On: this tab's JSON responses are rewritten as "${current}".` : `Off. Pick worst-case data for ${origin}, then reload with it.${held ? '' : ' The first time, your browser asks to allow access to this site.'}`;
  $('variant').disabled = Boolean(current);
  $('go').textContent = current ? 'Turn off and reload' : 'Turn on and reload';
  $('form').hidden = false;
}

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (current) {
    await inPage((key) => sessionStorage.removeItem(key), [KEY]);
    await chrome.scripting.unregisterContentScripts({ ids: [scriptId] }).catch(() => {});
    await chrome.permissions.remove(site).catch(() => {});
  } else {
    // Asked first, inside the click; the rest is done before the answer in case the prompt closes this popup.
    const asking = chrome.permissions.request(site);
    await chrome.scripting.unregisterContentScripts({ ids: [scriptId] }).catch(() => {});
    await chrome.scripting.registerContentScripts([{ id: scriptId, matches: site.origins, js: ['worst-case.js'], world: 'MAIN', runAt: 'document_start', persistAcrossSessions: false }]);
    await inPage((key, value) => sessionStorage.setItem(key, value), [KEY, $('variant').value]);
    if (!(await asking)) {
      await chrome.scripting.unregisterContentScripts({ ids: [scriptId] }).catch(() => {});
      await inPage((key) => sessionStorage.removeItem(key), [KEY]);
      return ($('status').textContent = 'Not turned on: it needs access to this site to rewrite its responses.');
    }
  }
  await chrome.tabs.reload(tab.id);
  window.close();
});
