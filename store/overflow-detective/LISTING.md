# Overflow Detective: store listing

One package for every store: `npm run package` writes `dist/overflow-detective-<version>.zip`. Copy the fields below into each store's form. The rules these follow are in `claude/publishing-rules/` (outside this repo); refresh them with `node refresh.mjs` before each submission.

## Every store

- **Name:** Overflow Detective
- **Summary** (Chrome's manifest description, AMO's summary; 132 characters at most): Outlines what makes a page scroll sideways or cuts text off, and names the CSS cause of each. Runs only when you click it.
- **Homepage:** https://frontendcasebook.com/tools/overflow/
- **Support:** https://github.com/frontendcasebook/casebook-extensions/issues
- **Privacy policy:** https://github.com/frontendcasebook/casebook-extensions/blob/main/PRIVACY.md
- **Licence:** MIT
- **Category:** Developer Tools (Chrome, Edge); Web Development (Opera, Firefox desktop and Android). Opera has no Developer Tools category.

### Description (Edge needs 250 to 10,000 characters; Opera asks how it is used and what it looks like)

> A page that scrolls sideways on a phone usually has one element to blame: a long email or URL with no place to break, a flex item that won't shrink, an image with no max-width, a fixed width, or something positioned past the edge. Overflow Detective finds it for you.
>
> How to use it: open the page at the width where it scrolls sideways, then click the Overflow Detective button in the toolbar. On Firefox for Android, it's in the Extensions menu.
>
> What you see: each element that sticks out gets a dashed red outline. A panel at the bottom of the page says how far the page scrolls and at what width, lists the worst offenders with the CSS cause of each, and counts the boxes that cut text off with overflow: hidden. The full list goes to the browser console as a table. Click the button again, or press Close, and the page is exactly as it was.
>
> What it doesn't do: it runs only in the tab you click it on, and only when you click. It collects nothing, stores nothing and makes no network request. Its code is open source and unminified: https://github.com/frontendcasebook/casebook-extensions
>
> It uses the same detector as the Overflow Detective bookmarklet on frontendcasebook.com, and works on pages whose security policy blocks bookmarklets.

### Images (in this folder)

| File | Use it for |
| --- | --- |
| `screenshot-1-culprit.png`, `screenshot-2-cut-text.png`, `screenshot-3-clean.png` (1280×800) | Chrome, Edge, Firefox |
| `screenshot-*-800x500.png` (800×500) | Opera (it asks for 612×408 and allows up to 800×600) |
| `promo-440x280.png` | Chrome small promo tile; Edge small promotional tile |
| `logo-300x300.png` | Edge extension logo |
| `extensions/overflow-detective/icons/128.png` | Chrome store icon (96 px of art in 16 px of transparent margin) |

Each screenshot is the real `detector.js` run on a 390 px demo page with made-up names.

## Chrome Web Store: Privacy practices tab

- **Single purpose:** Shows which elements make the current page scroll sideways or cut text off, and names the CSS cause of each, when the user clicks the toolbar button.
- **activeTab justification:** Gives access to the current tab only after the user clicks the toolbar button, so the extension can measure that page's elements. It never runs on any other tab or site.
- **scripting justification:** Runs the measuring script, `detector.js` from the package, in the tab the user clicked on. Nothing is fetched from the network.
- **Remote code:** No, I am not using remote code.
- **Data usage:** tick **Website content**: the extension reads the page's element sizes, CSS and text to measure it, on the device only, and keeps and sends nothing. Chrome's user data FAQ asks for this even when data never leaves the device. Tick all three certifications: no selling or transfer to third parties beyond the approved uses, no use or transfer unrelated to the single purpose, no use or transfer for creditworthiness or lending.
- **Test instructions:** none needed; there is no sign-in. Open any page narrower than its content (for example a phone-width window) and click the button.

## Firefox Add-ons (AMO)

- **Distribution:** On this site (listed).
- **Platforms:** Firefox and Firefox for Android. The manifest sets `gecko` 140 and `gecko_android` 142, the first versions with built-in data consent, and declares `data_collection_permissions: { required: ["none"] }`, so the install prompt says it collects no data. `web-ext lint` reports no Firefox for Android problems. The extension hasn't been tried on an Android phone: there was no emulator on the build Mac.
- **Source code:** Yes. Upload `dist/casebook-extensions-source.zip` from `npm run package`, because `detector.js` is written by a script (`npm run sync`).
- **Notes for reviewers:** `detector.js` is not minified. It is `lib/overflow.mjs` and `lib/overflow-detective.mjs` from the npm package `@frontendcasebook/layout-lint@0.1.1`, joined, with their import and export lines removed, and wrapped in a function. To rebuild: `npm ci && npm run sync && npm run package`, then compare `extensions/overflow-detective/` with the uploaded package. Running `npm test` checks the committed copy against the package.

## Microsoft Edge Add-ons

- **Search terms:** overflow, horizontal scroll, responsive design, CSS layout, mobile layout, web developer, debugging
- **Privacy page:** Partner Center asks what Chrome asks. Give the same answers as in the Chrome Web Store section above: the single purpose, a justification for each permission, No to remote code, the same data usage boxes and all the certifications, then the privacy policy URL.
- **Availability:** public, all markets.

## Opera add-ons

- Upload the same ZIP. Use the 800×500 screenshots.
- **Source code:** the package is unminified, so none is needed. If the reviewer asks, send the source ZIP and the AMO reviewer notes above.

## Safari

Not submitted: that needs the Apple Developer Program ($99 a year), your decision. To try it on a Mac: Safari > Settings > Advanced, tick **Show features for web developers**; then Settings > Developer > **Add Temporary Extension…**, approve Safari's unsigned-extension prompt, and pick `extensions/overflow-detective`. Safari removes temporary extensions after 24 hours or when it quits. Testing on an iPhone needs Xcode, which this Mac doesn't have.
