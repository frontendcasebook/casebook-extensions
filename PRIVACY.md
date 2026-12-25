# Privacy

This covers every extension in this repository: Overflow Detective, Worst Case Switch, and the others as they are added.

- **What they collect:** nothing. No browsing history, page content, personal data, analytics or crash reports leave your browser.
- **What they send:** nothing. They make no network request of their own.
- **What they read, on your device only:**
  - Overflow Detective measures the elements of the page you click it on: their sizes, their CSS and their text.
  - Worst Case Switch reads the address of the current tab, to know which site to turn on for. While it is on, it reads that site's JSON API responses inside the page and rewrites them.

  Neither keeps nor sends what it reads.
- **What they store:**
  - Overflow Detective stores nothing.
  - Worst Case Switch keeps the name of the worst-case data you picked in that tab's session storage for the site, so the choice survives the reload. Turning the switch off removes it, and the browser clears it when the tab closes.
- **Where they run:**
  - Overflow Detective runs only in the tab where you click its button. It uses the `activeTab` permission, which gives no access to any other tab or site.
  - Worst Case Switch asks for access to one site when you turn it on there, and your browser shows that request. While it has that access, its script loads on that site's pages and does nothing unless the switch is on in that tab. Turning the switch off gives the access back. If you close the tab without turning it off, the access stays until you turn the switch off on that site or remove it in your browser's extension settings.

The code is in this repository, unminified. If that ever changes, this page will say so before the new version is published, and the store listings will be updated to match.

Questions: open an issue at https://github.com/frontendcasebook/casebook-extensions/issues.
