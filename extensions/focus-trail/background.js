// Transitions off while it measures, or a ring that fades in reads as no ring.
const css = '*, *::before, *::after { transition: none !important; }';

async function run(tab) {
  const target = { tabId: tab.id };
  try {
    await chrome.scripting.insertCSS({ target, css, origin: 'USER' });
    await chrome.scripting.executeScript({ target, files: ['trail.js'] });
    await chrome.scripting.removeCSS({ target, css, origin: 'USER' });
  } catch {
    chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    chrome.action.setTitle({ tabId: tab.id, title: "Focus Trail can't run here: browsers keep their own pages and store pages closed to extensions." });
  }
}

chrome.action.onClicked.addListener(run);
