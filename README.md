# Casebook extensions

Browser extensions from [The Frontend Casebook](https://frontendcasebook.com), one per job. Each runs only when you ask it to, collects nothing and makes no network request.

| Extension | What it does | Browsers |
| --- | --- | --- |
| [Overflow Detective](extensions/overflow-detective) | Outlines what makes the page scroll sideways or cuts text off, and names the CSS cause of each | Chrome, Edge and Opera (tested in Chromium); Firefox (tested on desktop); Safari and Firefox for Android (not tested yet) |
| [Stream Recorder](extensions/stream-recorder) | A DevTools panel that times each chunk of streamed fetch and server-sent event responses, and saves them as a test tape | Chrome, Edge and Opera (tested in Chromium, its DevTools panel included); Firefox desktop (recorder tested; the panel inside Firefox's DevTools not yet). Desktop only: phones have no DevTools |
| [Worst Case Switch](extensions/worst-case) | Rewrites the current tab's JSON API responses into worst-case data, like 80-character tokens, emoji or empty lists, until you turn it off | Chrome, Edge and Opera (tested in Chromium); Firefox (tested on desktop); Safari and Firefox for Android (not tested yet) |

![Overflow Detective on a phone-width page: the email that will not break is outlined, and the panel names the flex item and the unbreakable token as causes](store/overflow-detective/screenshot-1-culprit.png)

## Overflow Detective

Open a page at the width where it scrolls sideways, then click the button. The culprits get a dashed outline, and a panel at the bottom says how far the page scrolls, which element sticks out and why:

```
The page scrolls 250px sideways at 390px wide. Outlined: 1.
250px past the edge: ul > li > span. A flex item that will not shrink below its content (min-width: auto). A long word, URL or token with no place to break.
```

Click again, or press **Close**, to remove the outlines and the panel. The full list goes to the console as a table.

It is the same detector as the [bookmarklet on frontendcasebook.com/tools/overflow/](https://frontendcasebook.com/tools/overflow/) and the [`layout-lint`](https://www.npmjs.com/package/@frontendcasebook/layout-lint) command. Unlike the bookmarklet, it also works on pages whose Content Security Policy blocks bookmarklets.

## Worst Case Switch

![Worst Case Switch on a team page: every name is now an 80-character token, the rows run past the edge of the phone, and the popup says the tab's responses are rewritten as "No spaces"](store/worst-case/screenshot-2-broken.png)

Open your app, click the button, pick the worst-case data and choose **Turn on and reload**. The tab reloads, and every JSON response the page fetches, with `fetch` or `XMLHttpRequest`, comes back rewritten. There are thirteen kinds: long text, 80-character tokens with no spaces, empty values, no items, one letter, 12-digit and negative numbers, non-Latin text with emoji, Arabic, far dates, one item, 40 items and nulls. The tab's title starts with `[Worst case: …]`, and the console names each rewritten URL. Open the popup again and choose **Turn off and reload** to get the real data back.

It is on for one tab at a time: other tabs on the same site keep the real data. The first time you turn it on for a site, your browser asks to allow access to it. If the popup closes when you allow it, reload the page.

It uses the same generator as the [worst-case data page](https://frontendcasebook.com/tools/fixtures/) and `layout-lint --worst-case`.

## Stream Recorder

![Stream Recorder in Chromium's DevTools: a streamed chat reply listed chunk by chunk, with a 1,472 ms stall in red](store/stream-recorder/screenshot-2-chunks.png)

DevTools shows a streamed response as one finished body, so time to first token, stalls and chunk order can't be seen. Open DevTools on your chat or live-feed page, pick the **Streams** tab and press **Record**, then make the page stream. Each streamed response gets a row: the time to headers and to the first chunk, the number of chunks, the longest gap and the total. Gaps of a second or more are red. Click a row to see every chunk with its time, the gap before it, its size and its text.

It records `fetch` responses sent as server-sent events (`text/event-stream`), NDJSON or plain text, and `EventSource` connections. Use **Reload and record** for streams that start as the page loads. Chunks are read as the page reads them, so the page still gets the same bytes, and cancelling a stream still closes it.

**Save** writes the stream as a tape: each event with its time from the request, as `[ms, event]` pairs. That is the format of agent-tape, the Casebook's player for replaying agent streams in tests; its npm package is not published yet. Events that follow [AG-UI](https://docs.ag-ui.com/concepts/events) keep their shape; anything else becomes AG-UI's `RAW` event. Query strings are left out, so keys in a URL don't end up in a test file.

```js
// Recorded by Stream Recorder: POST http://app.example.com/api/chat
export default {
  agent: {
    start: [
      [3,{"type":"RUN_STARTED","threadId":"t1","runId":"r1"}],
      [426,{"type":"TEXT_MESSAGE_CONTENT","messageId":"m1","delta":"Search "}],
      [2257,{"type":"TEXT_MESSAGE_CONTENT","messageId":"m1","delta":"Exports "}],
    ],
  },
};
```

## Install

Store listings are on their way. Until then, load an extension unpacked, with `<name>` as `overflow-detective`, `worst-case` or `stream-recorder`:

- **Chrome, Edge, Opera:** open `chrome://extensions` (`edge://extensions`, `opera://extensions`), turn on Developer mode, choose **Load unpacked** and pick `extensions/<name>`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…** and pick `extensions/<name>/manifest.json`.
- **Safari:** in Safari's settings, under **Developer**, choose **Add Temporary Extension…** and pick the `extensions/<name>` folder.

## Development

```sh
npm ci
npx playwright install chromium firefox
npm run lint      # web-ext lint, Firefox desktop and Android rules included
npm test          # Chromium and Firefox: Overflow Detective against the bookmarklet on ten pages, Worst Case Switch on a sample app, Stream Recorder on timed streams and in Chromium's DevTools
npm run package   # dist/<extension>-<version>.zip, one ZIP for every store
```

`npm run sync` writes three files from `@frontendcasebook/layout-lint`, with their `import` and `export` lines removed:

- `extensions/overflow-detective/detector.js`, from the overflow detector;
- `extensions/worst-case/worst-case.js`, the worst-case generator joined with `src/worst-case-rewrite.js`;
- `extensions/worst-case/variants.json`, the variant names and descriptions the popup lists.

A test fails if a committed copy drifts from the package. `npm run icons` renders each `icon.svg`, and `node scripts/store-images.mjs` renders the store images in `store/`.

## Privacy

Nothing is collected, sent or stored. See [PRIVACY.md](PRIVACY.md).

## Licence

MIT
