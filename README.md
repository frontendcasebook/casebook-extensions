# Casebook extensions

Browser extensions from [The Frontend Casebook](https://frontendcasebook.com), one per job. Each runs only when you click its button, collects nothing and makes no network request.

| Extension | What it does | Browsers |
| --- | --- | --- |
| [Overflow Detective](extensions/overflow-detective) | Outlines what makes the page scroll sideways or cuts text off, and names the CSS cause of each | Chrome, Edge and Opera (tested in Chromium); Firefox (tested on desktop); Safari and Firefox for Android (not tested yet) |

![Overflow Detective on a phone-width page: the email that will not break is outlined, and the panel names the flex item and the unbreakable token as causes](store/overflow-detective/screenshot-1-culprit.png)

## Overflow Detective

Open a page at the width where it scrolls sideways, then click the button. The culprits get a dashed outline, and a panel at the bottom says how far the page scrolls, which element sticks out and why:

```
The page scrolls 250px sideways at 390px wide. Outlined: 1.
250px past the edge: ul > li > span. A flex item that will not shrink below its content (min-width: auto). A long word, URL or token with no place to break.
```

Click again, or press **Close**, to remove the outlines and the panel. The full list goes to the console as a table.

It is the same detector as the [bookmarklet on frontendcasebook.com/tools/overflow/](https://frontendcasebook.com/tools/overflow/) and the [`layout-lint`](https://www.npmjs.com/package/@frontendcasebook/layout-lint) command. Unlike the bookmarklet, it also works on pages whose Content Security Policy blocks bookmarklets.

### Install

Store listings are on their way. Until then, load it unpacked:

- **Chrome, Edge, Opera:** open `chrome://extensions` (`edge://extensions`, `opera://extensions`), turn on Developer mode, choose **Load unpacked** and pick `extensions/overflow-detective`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…** and pick `extensions/overflow-detective/manifest.json`.
- **Safari:** in Safari's settings, under **Developer**, choose **Add Temporary Extension…** and pick the `extensions/overflow-detective` folder.

## Development

```sh
npm ci
npx playwright install chromium firefox
npm run lint      # web-ext lint, Firefox desktop and Android rules included
npm test          # Chromium and Firefox, against the bookmarklet on ten pages
npm run package   # dist/<extension>-<version>.zip, one ZIP for every store
```

`extensions/overflow-detective/detector.js` is copied from `@frontendcasebook/layout-lint` by `npm run sync`, with its `import` and `export` lines removed. A test fails if the committed copy drifts from the package.

## Privacy

Nothing is collected, sent or stored. See [PRIVACY.md](PRIVACY.md).

## Licence

MIT
