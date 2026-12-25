export const HINTS = {
  'paste-error-without-learning': {
    title: 'Paste Error, Zero Learning (Anti-pattern)',
    concept: 'The value before the dot was undefined or null when this line ran. Usually it is data that has not arrived yet, a property with another name, or a response with a different shape.',
    check: [
      'In the stack, click the first frame in your own code, not a library.',
      'Put a breakpoint on that line and read the value before the dot in the Scope pane.',
      'In Network, open the response it came from: is the field there, under that name, on the first render too?',
    ],
  },
  'temporal-dead-zone-hooks': {
    title: 'TDZ Bugs That Only Show in Production',
    concept: 'A const, let or class was used before the line that declares it had run. Unlike function declarations, these are not usable early, so the order of lines matters, often on a branch that only some users reach.',
    check: [
      'Search the sources for the name in the message (Ctrl+Shift+F, or Cmd+Option+F on a Mac) and find where it is declared.',
      'Is it used above that line in the same scope, for example from a useState initializer or the top of a module?',
      'Which data makes that branch run? Try it with saved state, not empty storage.',
    ],
  },
  'this-four-rules': {
    title: 'Four Rules of this (Without Memorizing)',
    concept: 'this is set by how a function is called, not where it is written. Passing this.method as a callback loses the object, so this becomes the element, undefined or the window.',
    check: [
      'Put a breakpoint inside the method and read this in the Scope pane.',
      'Find the call: is the method passed as a callback, to addEventListener, setTimeout, then or an event prop?',
      'Go through the four rules in order: new, then call, apply or bind, then a method call on an object, then the default.',
    ],
  },
  'promise-chain-errors': {
    title: 'Promise Chains That Swallow Errors',
    concept: 'A promise rejected and nothing handled it, or res.json() read an HTML page, often an error or sign-in page, as JSON. fetch does not reject on a 404 or 500: check res.ok yourself.',
    check: [
      'In Network, find the request and read its status and response. HTML where you expected JSON?',
      'Look for a then with no return, an empty catch, or an async call with no await.',
      'Turn on pausing on exceptions in the debugger to stop where it rejects.',
    ],
  },
  'deploy-skew-chunk-404': {
    title: 'The Deploy That Broke Every Open Tab',
    concept: 'The page asked for a lazy-loaded file from the build it was loaded with, and a newer deploy had removed that file. Tabs left open across a deploy hit it on their next lazy route.',
    check: [
      'In Network, filter to JS: does the missing file return a 404, or HTML instead of JavaScript?',
      'Was there a deploy since this tab loaded? Compare the file name with the files the server has now.',
      'Reload. If the error goes away, the old build was asking for old files.',
    ],
  },
  'local-storage-quota': {
    title: 'localStorage Quota and Privacy',
    concept: 'Each site gets a small, fixed localStorage quota, about 5 MB in most browsers, and setItem throws once it is full. Code that writes on every change fills it over time.',
    check: [
      'In the Application or Storage panel, open Local Storage: which keys are biggest, and which keep growing?',
      'Find the setItem call in the stack: is it in a try and catch, and does anything remove old entries?',
      'Does it write on every keystroke? Write less often, and keep only recent entries.',
    ],
  },
  'structured-clone-postmessage': {
    title: 'structuredClone vs JSON in Workers',
    concept: 'postMessage and structuredClone copy data with the structured clone algorithm. Functions and DOM nodes cannot be copied, so a value holding one throws, and class instances arrive without their methods.',
    check: [
      'Put a breakpoint before the postMessage or structuredClone call and look through the value for functions, elements or class instances.',
      'Send plain data, like strings, numbers, arrays, plain objects, Dates and Maps, and rebuild objects on the other side.',
      'For large buffers, pass them in the transfer list instead of copying them.',
    ],
  },
  'fetch-race-abort': {
    title: 'fetch + AbortController: Cancel Ghost Requests',
    concept: 'A request was cancelled with an AbortController, or timed out with AbortSignal.timeout(). Often that is on purpose, like a newer search replacing an older one, and the error should be ignored, not shown.',
    check: [
      'Find where abort() is called: was this request meant to be cancelled?',
      'In Network, a cancelled request has no response. Did it get one?',
      'Catch it and check err.name: ignore AbortError on purpose, and treat TimeoutError as a slow network.',
    ],
  },
  'csp-inline-script': {
    title: 'CSP Without Breaking Your Static Site',
    concept: 'The page’s Content-Security-Policy does not allow this script: an inline script, an onclick attribute, or a source missing from script-src. The browser blocks it before it runs.',
    check: [
      'In Network, select the page itself and read its Content-Security-Policy response header, or look for a meta http-equiv tag.',
      'Find the blocked script: inline code needs a nonce or hash, and an inline handler should become addEventListener.',
      'Try a new policy as Content-Security-Policy-Report-Only first, to see what it would block.',
    ],
  },
  'clickjacking-frame-ancestors': {
    title: 'frame-ancestors and Clickjacking',
    concept: 'The framed page told the browser not to show it in a frame, with X-Frame-Options or CSP frame-ancestors. That protects it from clickjacking, so any fix belongs in that page’s headers, if you own it.',
    check: [
      'In Network, select the framed page and read its X-Frame-Options and Content-Security-Policy response headers.',
      'Is the page doing the framing listed in frame-ancestors? Origins must match exactly, scheme and port included.',
      'If you do not own the framed page, link to it instead of framing it.',
    ],
  },
  'service-worker-stale': {
    title: 'Service Worker Stale Shell',
    concept: 'A service worker served an old copy of the page, and that old page asked for script files a newer deploy had removed.',
    check: [
      'In the Application panel, open Service workers: is one running, and is a newer one waiting?',
      'In Network, see which responses came from the service worker.',
      'Bypass the service worker for the network, reload, and see whether the error is gone.',
    ],
  },
  'hydration-two-trees': {
    title: 'Two Trees: Hydration Explained',
    concept: 'The HTML from the server and the first render in the browser came out different, so React could not attach to the server’s HTML. Dates, random values, window checks and locale formatting during render are the usual causes.',
    check: [
      'Read the full error, from the react.dev link or a development build, to see which text or attribute differed.',
      'View the page source, not Elements, to see what the server sent, and compare it with the first render.',
      'Look in render for Date.now(), Math.random(), typeof window, localStorage or toLocaleString.',
    ],
  },
  'resize-observer-loop': {
    title: 'ResizeObserver Loop Limit',
    concept: 'A ResizeObserver callback changed the size of something it observes, so the browser could not deliver every notification in one frame. Often harmless, but it can hide a layout that keeps flipping.',
    check: [
      'Find the observer callback: does it set a size or style on an element it observes?',
      'Check that the box it measures, content-box or border-box, matches the one it sets.',
      'Read sizes in the callback and set them in the next frame, or on an element it does not observe.',
    ],
  },
};

export const FALLBACK = {
  title: 'Errors and symptoms',
  url: 'https://frontendcasebook.com/errors/',
  concept: 'This message is not in the Casebook’s error atlas yet. Start from what changed last: new code, a new dependency, new data or a deploy.',
  check: [
    'Click the first stack frame in your own code and put a breakpoint there.',
    'In Network, look for failed or unexpected responses around the time of the error.',
    'Look the message up in MDN’s JavaScript error reference.',
  ],
};
