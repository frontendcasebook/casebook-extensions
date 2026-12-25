# Stream Recorder: store listing

One package for every store: `npm run package` writes `dist/stream-recorder-<version>.zip`. Copy the fields below into each store's form. The rules these follow are in `claude/publishing-rules/` (outside this repo); refresh them with `node refresh.mjs` before each submission.

## Every store

- **Name:** Stream Recorder
- **Summary** (Chrome's manifest description, AMO's summary; 132 characters at most): A DevTools panel that times each chunk of streamed fetch and server-sent event responses, and saves them as a test tape.
- **Homepage:** https://frontendcasebook.com/sse-vs-websocket/
- **Support:** https://github.com/frontendcasebook/casebook-extensions/issues
- **Privacy policy:** https://github.com/frontendcasebook/casebook-extensions/blob/main/PRIVACY.md
- **Licence:** MIT
- **Category:** Developer Tools (Chrome, Edge); Web Development (Opera, Firefox desktop). Opera has no Developer Tools category.
- **Desktop only:** it is a DevTools panel, and phone browsers have no DevTools.

### Description (Edge needs 250 to 10,000 characters; Opera asks how it is used and what it looks like)

> DevTools shows a streamed response, like an AI chat reply or a live feed, as one finished body. You can't see the time to the first token, where the stream stalls, or the order the chunks came in. Stream Recorder adds a Streams panel to DevTools that shows all three.
>
> How to use it: open DevTools on your page, pick the Streams tab and press Record, then make the page stream, for example by sending a chat message. For a stream that starts as the page loads, press Reload and record.
>
> What you see: one row per streamed response, with the time to headers, the time to the first chunk, the number of chunks, the longest gap and the total time. Gaps of a second or more are red. Click a row to see every chunk with its time, the gap before it, its size and its text. It records fetch responses sent as server-sent events, NDJSON or plain text, and EventSource connections. The page gets the same bytes, and cancelling a stream still closes it.
>
> Save writes the stream as a test tape: each event with its time from the request, ready to replay in tests. Query strings are left out, so keys in a URL don't end up in a test file.
>
> What it doesn't do: it asks for no permissions, runs only inside DevTools on the tab DevTools is open on, and only after you press Record. It collects nothing, sends nothing and makes no network request. Its code is open source and unminified: https://github.com/frontendcasebook/casebook-extensions

### Images (in this folder)

| File | Use it for |
| --- | --- |
| `screenshot-1-list.png`, `screenshot-2-chunks.png`, `screenshot-3-tape.png` (1280×800) | Chrome, Edge, Firefox |
| `screenshot-*-800x500.png` (800×500) | Opera (it asks for 612×408 and allows up to 800×600) |
| `promo-440x280.png` | Chrome small promo tile; Edge small promotional tile |
| `logo-300x300.png` | Edge extension logo |
| `extensions/stream-recorder/icons/128.png` | Chrome store icon (96 px of art in 16 px of transparent margin) |

Shots 1 and 2 are real captures of Chromium's own DevTools, in its dark theme, with the Streams panel recording a demo chat page called app.example.com. Shot 3 shows the real tape that Save wrote for that stream.

## Chrome Web Store: Privacy practices tab

- **Single purpose:** A DevTools panel that shows the timing of each chunk of the inspected page's streamed responses, and saves a stream as a test file.
- **Permission justifications:** none to give; the manifest asks for no permissions. The panel uses the DevTools extension API, which needs none.
- **Remote code:** No, I am not using remote code. The panel runs `recorder.js`, from the package, in the inspected page with `devtools.inspectedWindow.eval` and `reload({ injectedScript })`. Nothing is fetched from the network.
- **Data usage:** tick **Website content**: while recording, it reads the text of the page's streamed responses. Also tick **Web browsing activity**: it reads the addresses those responses come from. Both stay on the device, in the page and the panel, until the page reloads or DevTools closes; Save writes a file only when the user presses it. Chrome's user data FAQ asks for this even when data never leaves the device. Tick all three certifications: no selling or transfer to third parties beyond the approved uses, no use or transfer unrelated to the single purpose, no use or transfer for creditworthiness or lending.
- **Test instructions:** no sign-in needed. Open any website, for example https://frontendcasebook.com/book/cards/, open DevTools, pick the Streams tab and press Record. Then, in the DevTools console, run:
  `fetch('data:text/event-stream,data:%20hello%0A%0Adata:%20world%0A%0A').then((r) => r.text())`
  The Streams tab shows one SSE row with 1 chunk. Click it to see the chunk, and press Save to download its tape with the events "hello" and "world".

## Firefox Add-ons (AMO)

- **Distribution:** On this site (listed).
- **Platforms:** Firefox desktop only. Leave **Firefox for Android** unticked: Android has no DevTools. The manifest sets `gecko` 140, and `gecko_android` 142 only so `web-ext lint` accepts `data_collection_permissions: { required: ["none"] }`.
- **Source code:** No. Every file is hand-written and unminified; nothing is generated.
- **Notes for reviewers:** use the test instructions from the Chrome section above. The DevTools page adds one panel. On Record, the panel runs the packaged `recorder.js` in the inspected page with `devtools.inspectedWindow.eval`. On Reload and record, it passes the same file as `reload({ injectedScript })`. `recorder.js` wraps `fetch` and `EventSource` so it can time the chunks of streamed responses as the page reads them. The panel polls `window.__casebookStreams.take()` twice a second. No network requests, no storage, no permissions.

## Microsoft Edge Add-ons

- **Search terms:** DevTools, streaming, server-sent events, SSE, fetch, AI chat, time to first token
- **Privacy page:** Partner Center asks what Chrome asks. Give the same answers as in the Chrome Web Store section above: the single purpose, a justification for each permission, No to remote code, the same data usage boxes and all the certifications, then the privacy policy URL.
- **Availability:** public, all markets.

## Opera add-ons

- Upload the same ZIP. Use the 800×500 screenshots.
- **Source code:** the package is unminified and nothing is generated, so none is needed.

## Safari

Not submitted: that needs the Apple Developer Program ($99 a year), your decision. Safari supports DevTools extension panels (Web Inspector), but this one hasn't been tried there; this Mac has no Xcode. To try it: Safari > Settings > Advanced, tick **Show features for web developers**; then Settings > Developer > **Add Temporary Extension…**, approve Safari's unsigned-extension prompt, and pick `extensions/stream-recorder`. Open Web Inspector and look for the Streams tab.
