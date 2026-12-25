# Privacy

This covers every extension in this repository: Overflow Detective, Worst Case Switch, Stream Recorder, Console Coach, Focus Trail, and the others as they are added.

- **What they collect:** nothing. No browsing history, page content, personal data, analytics or crash reports leave your browser.
- **What they send:** nothing. They make no network request of their own.
- **What they read, on your device only:**
  - Overflow Detective measures the elements of the page you click it on: their sizes, their CSS and their text.
  - Focus Trail reads the elements of the page you click it on that can take focus: their position, their CSS before and after focus, and their text or label.
  - Worst Case Switch reads the address of the current tab, to know which site to turn on for. While it is on, it reads that site's JSON API responses inside the page and rewrites them.
  - Console Coach, while its panel is open, reads the uncaught errors and rejected promises of the page DevTools is open on: each message and its stack. It also reads what you paste or type into the panel.
  - Stream Recorder, while you record, reads the streamed responses of the page DevTools is open on (fetch streams and EventSource connections): their addresses, timing and text.

  None of them sends what it reads.
- **What they store:**
  - Overflow Detective and Focus Trail store nothing.
  - Console Coach keeps the errors it has seen, and your answers, in its panel until you close DevTools. Nothing is saved to disk. Copy puts the summary on your clipboard only when you press it.
  - Stream Recorder keeps a recording in that page's memory and in its DevTools panel, until the page reloads or you close DevTools. It writes a file to your computer only when you press Save; the saved file leaves out each address's query string.
  - Worst Case Switch keeps the name of the worst-case data you picked in that tab's session storage for the site, so the choice survives the reload. Turning the switch off removes it, and the browser clears it when the tab closes.
- **Where they run:**
  - Overflow Detective runs only in the tab where you click its button. It uses the `activeTab` permission, which gives no access to any other tab or site.
  - Focus Trail runs only in the tab where you click its button, with the same `activeTab` permission. It focuses each tab stop once, as pressing Tab would, so the page's own focus and blur handlers run; then it gives focus back. While it measures it adds a style sheet that turns transitions off, and removes it straight after.
  - Console Coach runs only inside DevTools, on the tab DevTools is open on, once you open its panel. It adds two listeners to that page, for uncaught errors and rejected promises, and changes nothing else. It asks for no permissions.
  - Stream Recorder runs only inside DevTools, on the tab DevTools is open on, and only after you press Record or Reload and record. It asks for no permissions.
  - Worst Case Switch asks for access to one site when you turn it on there, and your browser shows that request. While it has that access, its script loads on that site's pages and does nothing unless the switch is on in that tab. Turning the switch off gives the access back. If you close the tab without turning it off, the access stays until you turn the switch off on that site or remove it in your browser's extension settings.

The code is in this repository, unminified. If that ever changes, this page will say so before the new version is published, and the store listings will be updated to match.

Questions: open an issue at https://github.com/frontendcasebook/casebook-extensions/issues.
