# Focus Trail: store listing

One package for every store: `npm run package` writes `dist/focus-trail-<version>.zip`. Copy the fields below into each store's form. The rules these follow are in `claude/publishing-rules/` (outside this repo); refresh them with `node refresh.mjs` before each submission.

## Every store

- **Name:** Focus Trail
- **Summary** (Chrome's manifest description, AMO's summary; 132 characters at most): Focuses each tab stop on the page and flags the ones with no visible focus ring, and where Tab jumps against the reading order.
- **Homepage:** https://frontendcasebook.com/tools/focus/
- **Support:** https://github.com/frontendcasebook/casebook-extensions/issues
- **Privacy policy:** https://github.com/frontendcasebook/casebook-extensions/blob/main/PRIVACY.md
- **Licence:** MIT
- **Category:** Developer Tools (Chrome, Edge); Web Development (Opera, Firefox desktop and Android). Opera has no Developer Tools category. Chrome and Edge also have Accessibility; Developer Tools fits better, because it checks pages you build rather than helping you read them.

### Description (Edge needs 250 to 10,000 characters; Opera asks how it is used and what it looks like)

> People who use a keyboard follow the focus ring around the page. When a page hides that ring with outline: none, or when Tab jumps from the bottom of a form back to the top, they get lost. Focus Trail finds both on the page you are looking at.
>
> How to use it: open the page and click the Focus Trail button in the toolbar. On Firefox for Android, it's in the Extensions menu. It focuses every tab stop once, the way pressing Tab would.
>
> What you see: a panel at the bottom of the page counts the tab stops and lists the problems. A jump against the reading order names its likely cause: a positive tabindex, CSS order, a reversed flex row, grid placement, positioning, a float or a transform. A stop where nothing on screen changes when it has focus is flagged, and so is a stop that is too small, off the page or cut off, so focus lands somewhere nobody can see. Each flagged stop gets its Tab number on the page. The full list goes to the browser console as a table. Click the button again, or press Close, to clear it all.
>
> What it doesn't do: it runs only in the tab you click it on, and only when you click. It collects nothing, stores nothing and makes no network request. Its code is open source and unminified: https://github.com/frontendcasebook/casebook-extensions
>
> It follows the same Tab order rules as the Focus order view on frontendcasebook.com, which works on HTML you paste.

### Images (in this folder)

| File | Use it for |
| --- | --- |
| `screenshot-1-jump.png`, `screenshot-2-ring.png`, `screenshot-3-clean.png` (1280×800) | Chrome, Edge, Firefox |
| `screenshot-*-800x500.png` (800×500) | Opera (it asks for 612×408 and allows up to 800×600) |
| `promo-440x280.png` | Chrome small promo tile; Edge small promotional tile |
| `logo-300x300.png` | Edge extension logo |
| `extensions/focus-trail/icons/128.png` | Chrome store icon (96 px of art in 16 px of transparent margin) |

Each screenshot is the real `trail.js` run on a 390 px demo page with made-up names.

## Chrome Web Store: Privacy practices tab

- **Single purpose:** When the user clicks the toolbar button, checks the current page's tab stops: which ones show no visible focus, and where the Tab order jumps against the reading order.
- **activeTab justification:** Gives access to the current tab only after the user clicks the toolbar button, so the extension can focus and measure that page's tab stops. It never runs on any other tab or site.
- **scripting justification:** Runs the checking script, `trail.js` from the package, in the tab the user clicked on, and adds a one-line style sheet that turns CSS transitions off while it measures, then removes it. Nothing is fetched from the network.
- **Remote code:** No, I am not using remote code.
- **Data usage:** tick **Website content**: the extension reads the page's focusable elements, their position, their CSS and their text or label, on the device only, and keeps and sends nothing. Chrome's user data FAQ asks for this even when data never leaves the device. Tick all three certifications: no selling or transfer to third parties beyond the approved uses, no use or transfer unrelated to the single purpose, no use or transfer for creditworthiness or lending.
- **Test instructions:** none needed; there is no sign-in. Open https://frontendcasebook.com/focus-visible-not-outline-none/ and click the button. The panel flags the demo buttons that use outline: none.

## Firefox Add-ons (AMO)

- **Distribution:** On this site (listed).
- **Platforms:** Firefox and Firefox for Android. The manifest sets `gecko` 140 and `gecko_android` 142, the first versions with built-in data consent, and declares `data_collection_permissions: { required: ["none"] }`, so the install prompt says it collects no data. `web-ext lint` reports no Firefox for Android problems. The extension hasn't been tried on an Android phone: there was no emulator on the build Mac.
- **Source code:** No. Every file is hand-written and unminified; nothing is generated.
- **Notes for reviewers:** on the toolbar click, `background.js` calls `scripting.insertCSS` with `* { transition: none !important }` (user origin), runs the packaged `trail.js` with `scripting.executeScript`, then calls `scripting.removeCSS`. `trail.js` lists the page's tab stops, focuses each once with `focus({ preventScroll: true })` to compare its computed style before and after, gives focus back, and draws its panel. No network requests, no storage.

## Microsoft Edge Add-ons

- **Search terms:** focus ring, keyboard navigation, tab order, focus-visible, accessibility testing, WCAG, web developer
- **Privacy page:** Partner Center asks what Chrome asks. Give the same answers as in the Chrome Web Store section above: the single purpose, a justification for each permission, No to remote code, the same data usage boxes and all the certifications, then the privacy policy URL.
- **Availability:** public, all markets.

## Opera add-ons

- Upload the same ZIP. Use the 800×500 screenshots.
- **Source code:** the package is unminified and nothing is generated, so none is needed.

## Safari

Not submitted: that needs the Apple Developer Program ($99 a year), your decision. `trail.js` itself is tested in WebKit and flags the same things there. To try the extension on a Mac: Safari > Settings > Advanced, tick **Show features for web developers**; then Settings > Developer > **Add Temporary Extension…**, approve Safari's unsigned-extension prompt, and pick `extensions/focus-trail`. Safari removes temporary extensions after 24 hours or when it quits. One Safari difference worth knowing: WebKit ignores `box-shadow` on a button that keeps its native look, so a box-shadow focus ring on such a button shows nothing in Safari, and Focus Trail run there says so. Testing on an iPhone needs Xcode, which this Mac doesn't have.
