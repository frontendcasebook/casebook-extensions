# Worst Case Switch: store listing

One package for every store: `npm run package` writes `dist/worst-case-<version>.zip`. Copy the fields below into each store's form. The rules these follow are in `claude/publishing-rules/` (outside this repo); refresh them with `node refresh.mjs` before each submission.

## Every store

- **Name:** Worst Case Switch
- **Summary** (Chrome's manifest description, AMO's summary; 132 characters at most): Rewrites a tab's JSON API responses into worst-case data, like 80-character tokens, emoji and empty lists, so broken layouts show.
- **Homepage:** https://frontendcasebook.com/tools/fixtures/
- **Support:** https://github.com/frontendcasebook/casebook-extensions/issues
- **Privacy policy:** https://github.com/frontendcasebook/casebook-extensions/blob/main/PRIVACY.md
- **Licence:** MIT
- **Category:** Developer Tools (Chrome, Edge); Web Development (Opera, Firefox desktop and Android). Opera has no Developer Tools category.

### Description (Edge needs 250 to 10,000 characters; Opera asks how it is used and what it looks like)

> Pages are built and reviewed with kind demo data, so a 100-character name, a missing field or a 12-digit number breaks them for real users first. Worst Case Switch shows you those breaks in your own app, in your own browser, without writing a single mock.
>
> How to use it: open your app, click the Worst Case Switch button, pick the worst-case data and choose Turn on and reload. On Firefox for Android, the button is in the Extensions menu. The first time you turn it on for a site, your browser asks to allow access to that site.
>
> What you see: the tab reloads, and every JSON response the page fetches comes back rewritten. There are thirteen kinds: long text, 80-character tokens with no spaces, empty values, no items, one letter, 12-digit and negative numbers, non-Latin text with emoji, Arabic, far dates, one item, 40 items and nulls. The tab's title starts with "[Worst case: …]", and the console names each rewritten URL. Open the popup again and choose Turn off and reload to get the real data back.
>
> What it doesn't do: it changes one tab at a time, and other tabs on the same site keep the real data. It rewrites responses inside the page, on your device. It collects nothing, sends nothing and makes no network request of its own. Its code is open source and unminified: https://github.com/frontendcasebook/casebook-extensions
>
> It uses the same generator as the worst-case data page on frontendcasebook.com and the layout-lint command's worst-case mode.

### Images (in this folder)

| File | Use it for |
| --- | --- |
| `screenshot-1-pick.png`, `screenshot-2-broken.png`, `screenshot-3-emoji.png` (1280×800) | Chrome, Edge, Firefox |
| `screenshot-*-800x500.png` (800×500) | Opera (it asks for 612×408 and allows up to 800×600) |
| `promo-440x280.png` | Chrome small promo tile; Edge small promotional tile |
| `logo-300x300.png` | Edge extension logo |
| `extensions/worst-case/icons/128.png` | Chrome store icon (96 px of art in 16 px of transparent margin) |

Each screenshot is a real capture: the built extension in Chromium on a 390 px demo page with made-up names, next to its own popup. The demo site is called app.example.com. Shot 1 shows a site that access was already granted for, so its popup leaves out the first-time access sentence.

## Chrome Web Store: Privacy practices tab

- **Single purpose:** While the user has the switch on, rewrites the current site's JSON API responses into worst-case test data, so developers can see how their layout handles long, empty or unusual data.
- **activeTab justification:** Opening the popup gives access to the current tab. The extension reads which site it shows and sets or clears the switch in that tab. It never touches any other tab.
- **scripting justification:** Registers `worst-case.js`, from the package, to run before the page's own scripts on the one site the user turned the switch on for. It also sets or clears the switch value in that tab's session storage. Nothing is fetched from the network.
- **Host permission justification** (optional, `http://*/*` and `https://*/*`): Requested at run time, through the browser's own prompt, for the one site the user turns the switch on for. It is given back when they turn the switch off. The rewrite has to run on every load of that site in that tab, before the page's scripts, and `activeTab` alone can't do that because its access ends when the page reloads.
- **Remote code:** No, I am not using remote code.
- **Data usage:** tick **Website content**: the extension reads and rewrites the site's JSON responses inside the page. Also tick **Web browsing activity**: it reads the current tab's address to know which site to turn on for. Both stay on the device; nothing is kept beyond the tab's session storage, and nothing is sent. Chrome's user data FAQ asks for this even when data never leaves the device. Tick all three certifications: no selling or transfer to third parties beyond the approved uses, no use or transfer unrelated to the single purpose, no use or transfer for creditworthiness or lending.
- **Test instructions:** no sign-in needed. Open https://frontendcasebook.com/book/cards/, click the button, choose No spaces, then Turn on and reload, and allow access to the site when asked. The flashcard shows an 80-character token in place of its question, and the tab's title starts with "[Worst case: No spaces]". Open the popup and choose Turn off and reload to bring the question back.

## Firefox Add-ons (AMO)

- **Distribution:** On this site (listed).
- **Platforms:** Firefox and Firefox for Android. The manifest sets `gecko` 140 and `gecko_android` 142, the first versions with built-in data consent, and declares `data_collection_permissions: { required: ["none"] }`: nothing is collected or sent. `web-ext lint` reports no Firefox for Android problems. The extension hasn't been tried on an Android phone: there was no emulator on the build Mac.
- **Source code:** Yes. Upload `dist/casebook-extensions-source.zip` from `npm run package`, because `worst-case.js` and `variants.json` are written by a script (`npm run sync`).
- **Notes for reviewers:**
  - `worst-case.js` is not minified. It is `lib/fixtures.mjs` from the npm package `@frontendcasebook/layout-lint@0.1.1`, with its import and export lines removed, joined with `src/worst-case-rewrite.js`, and wrapped in a function. The function returns at once unless the tab's session storage holds the switch value.
  - `variants.json` is the list of variant names and descriptions from the same package.
  - To rebuild: `npm ci && npm run sync && npm run package`, then compare `extensions/worst-case/` with the uploaded package. Running `npm test` checks the committed copies against the package.
  - Site access is optional and asked per site, with patterns that leave out the port, because Firefox match patterns can't hold one.
  - To try it: the test instructions in the Chrome section above work the same in Firefox.

## Microsoft Edge Add-ons

- **Search terms:** test data, edge cases, JSON, API, responsive design, web developer, QA
- **Privacy page:** Partner Center asks what Chrome asks. Give the same answers as in the Chrome Web Store section above: the single purpose, a justification for each permission, No to remote code, the same data usage boxes and all the certifications, then the privacy policy URL.
- **Availability:** public, all markets.

## Opera add-ons

- Upload the same ZIP. Use the 800×500 screenshots.
- **Source code:** the package is unminified, so none is needed. If the reviewer asks, send the source ZIP and the AMO reviewer notes above.

## Safari

Not submitted: that needs the Apple Developer Program ($99 a year), your decision. To try it on a Mac: Safari > Settings > Advanced, tick **Show features for web developers**; then Settings > Developer > **Add Temporary Extension…**, approve Safari's unsigned-extension prompt, and pick `extensions/worst-case`. Safari removes temporary extensions after 24 hours or when it quits. Whether Safari runs registered scripts in the page's own world (`world: "MAIN"`) hasn't been checked; this Mac has no Xcode to test with.
