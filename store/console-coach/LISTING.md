# Console Coach: store listing

One package for every store: `npm run package` writes `dist/console-coach-<version>.zip`. Copy the fields below into each store's form. The rules these follow are in `claude/publishing-rules/` (outside this repo); refresh them with `node refresh.mjs` before each submission.

## Every store

- **Name:** Console Coach
- **Summary** (Chrome's manifest description, AMO's summary; 132 characters at most): A DevTools panel that asks four questions about a console error, then shows what it means, what to check and the case behind it.
- **Homepage:** https://frontendcasebook.com/errors/
- **Support:** https://github.com/frontendcasebook/casebook-extensions/issues
- **Privacy policy:** https://github.com/frontendcasebook/casebook-extensions/blob/main/PRIVACY.md
- **Licence:** MIT
- **Category:** Developer Tools (Chrome, Edge); Web Development (Opera, Firefox desktop). Opera has no Developer Tools category.
- **Desktop only:** it is a DevTools panel, and phone browsers have no DevTools.

### Description (Edge needs 250 to 10,000 characters; Opera asks how it is used and what it looks like)

> Pasting a stack trace into a chat gets you a fix, and the same kind of bug comes back. Console Coach adds a Coach panel to DevTools that asks first, then teaches.
>
> How to use it: open DevTools on your page and pick the Coach tab. Uncaught errors and rejected promises appear in a list as they happen; press Reload and watch to catch the ones thrown while the page loads. Pick one, or paste a message from the Console. Answer four short questions: how to make it happen again, where it is, your guess, and one test that would show whether the guess is right.
>
> What you see: what the message means, in two sentences; three things to check in DevTools; the same error as the other browsers word it; and the Frontend Casebook case that explains it, with a demo and the fix. Your answers become a summary to paste when you ask someone for help.
>
> It knows the Chrome, Firefox and Safari wording of common errors, from undefined reads and the temporal dead zone to failed lazy imports, storage quota, structured clone, aborted fetches and Content Security Policy blocks. The atlas ships inside the extension, so it works offline. A message it doesn't know gets general steps and a link to the Casebook's errors page.
>
> What it doesn't do: it never writes or applies a fix. It asks for no permissions, runs only inside DevTools on the tab DevTools is open on, and only adds two listeners to that page, for uncaught errors and rejected promises. It collects nothing, sends nothing and makes no network request. Its code is open source and unminified: https://github.com/frontendcasebook/casebook-extensions

### Images (in this folder)

| File | Use it for |
| --- | --- |
| `screenshot-1-ask.png`, `screenshot-2-hint.png`, `screenshot-3-browsers.png` (1280×800) | Chrome, Edge, Firefox |
| `screenshot-*-800x500.png` (800×500) | Opera (it asks for 612×408 and allows up to 800×600) |
| `promo-440x280.png` | Chrome small promo tile; Edge small promotional tile |
| `logo-300x300.png` | Edge extension logo |
| `extensions/console-coach/icons/128.png` | Chrome store icon (96 px of art in 16 px of transparent margin) |

All three are real captures of Chromium's own DevTools, in its dark theme, with the Coach panel open on a demo shop page called shop.example.com. Shot 3 shows a message pasted in Firefox's wording reaching the same case.

## Chrome Web Store: Privacy practices tab

- **Single purpose:** A DevTools panel that helps a developer understand a console error: it asks four questions, then explains the error and links the case that covers it.
- **Permission justifications:** none to give; the manifest asks for no permissions. The panel uses the DevTools extension API, which needs none.
- **Remote code:** No, I am not using remote code. The panel runs `catcher.js`, from the package, in the inspected page with `devtools.inspectedWindow.eval` and `reload({ injectedScript })`. The error atlas is in the package. Nothing is fetched from the network.
- **Data usage:** tick **Website content**: it reads the inspected page's uncaught error messages and their stacks. Also tick **Web browsing activity**: stacks and some messages hold the addresses of the page's scripts and requests. Both stay on the device, in the panel, until DevTools closes; Copy puts the summary on the clipboard only when the user presses it. Chrome's user data FAQ asks for this even when data never leaves the device. Tick all three certifications: no selling or transfer to third parties beyond the approved uses, no use or transfer unrelated to the single purpose, no use or transfer for creditworthiness or lending.
- **Test instructions:** no sign-in needed. Open any website, for example https://frontendcasebook.com/book/cards/, open DevTools and pick the Coach tab. In the DevTools console, run:
  `setTimeout(() => { const items = undefined; items.map((x) => x); })`
  The Coach tab lists "Uncaught TypeError: Cannot read properties of undefined (reading 'map')". Click it, type anything into the four boxes and press Show the hint: it explains the error and links the case "Paste Error, Zero Learning (Anti-pattern)". To try the paste box, paste `Uncaught TypeError: can't access property "map", items is undefined`; it says Firefox prints this message and links the same case.

## Firefox Add-ons (AMO)

- **Distribution:** On this site (listed).
- **Platforms:** Firefox desktop only. Leave **Firefox for Android** unticked: Android has no DevTools. The manifest sets `gecko` 140, and `gecko_android` 142 only so `web-ext lint` accepts `data_collection_permissions: { required: ["none"] }`.
- **Source code:** Yes. Upload `casebook-extensions-source.zip`. `errors.js` and `atlas.js` are copied by `npm ci && npm run sync` from the published npm package `@frontendcasebook/explain` (unminified; `atlas.js` is its `lib/cases.json` error data). Every other file is hand-written.
- **Notes for reviewers:** use the test instructions from the Chrome section above. The DevTools page adds one panel. When it opens, the panel runs the packaged `catcher.js` in the inspected page with `devtools.inspectedWindow.eval`; Reload and watch passes the same file as `reload({ injectedScript })`. `catcher.js` adds an `error` listener and an `unhandledrejection` listener and keeps up to 50 messages; the panel reads them with `window.__casebookErrors.take()` twice a second. Matching happens in the panel against the packaged atlas. No network requests, no storage, no permissions.

## Microsoft Edge Add-ons

- **Search terms:** DevTools, console errors, debugging, JavaScript errors, error messages, learn to debug, TypeError
- **Privacy page:** Partner Center asks what Chrome asks. Give the same answers as in the Chrome Web Store section above: the single purpose, a justification for each permission, No to remote code, the same data usage boxes and all the certifications, then the privacy policy URL.
- **Availability:** public, all markets.

## Opera add-ons

- Upload the same ZIP. Use the 800×500 screenshots.
- **Source code:** if asked, link the repository; `npm ci && npm run sync` reproduces `errors.js` and `atlas.js`.

## Safari

Not submitted: that needs the Apple Developer Program ($99 a year), your decision. Safari supports DevTools extension panels (Web Inspector), but this one hasn't been tried there; this Mac has no Xcode. The matching is tested on Safari's wording: WebKit's real messages for eight errors reach their cases. To try the panel: Safari > Settings > Advanced, tick **Show features for web developers**; then Settings > Developer > **Add Temporary Extension…**, approve Safari's unsigned-extension prompt, and pick `extensions/console-coach`. Open Web Inspector and look for the Coach tab.
