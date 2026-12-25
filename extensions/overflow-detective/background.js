function run(tab) {
  return chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['detector.js'] }).catch(() => {
    chrome.action.setBadgeText({ tabId: tab.id, text: '!' });
    chrome.action.setTitle({ tabId: tab.id, title: "Overflow Detective can't run here: browsers keep their own pages and store pages closed to extensions." });
  });
}

chrome.action.onClicked.addListener(run);
