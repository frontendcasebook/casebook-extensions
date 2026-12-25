(() => {
  if (window.__casebookErrors) return 'Already watching';
  const MAX = 50;
  let found = [];
  const describe = (x) => {
    if (x instanceof Error || (typeof DOMException === 'function' && x instanceof DOMException)) return `${x.name}: ${x.message}`;
    try {
      return typeof x === 'object' && x ? JSON.stringify(x) : String(x);
    } catch {
      return String(x);
    }
  };
  const add = (kind, text, stack) => {
    text = String(text).slice(0, 2000);
    const same = found.find((e) => e.text === text);
    if (same) same.count++;
    else if (found.length < MAX) found.push({ kind, text, stack: String(stack ?? '').slice(0, 4000), count: 1 });
  };
  // Listeners only: wrapping console.error would point every Console source link at this file.
  addEventListener('error', (e) => e instanceof ErrorEvent && add('error', e.message || describe(e.error), e.error?.stack), true);
  addEventListener('unhandledrejection', (e) => add('rejection', `Uncaught (in promise) ${describe(e.reason)}`, e.reason?.stack));
  window.__casebookErrors = {
    take: () => {
      const out = found;
      found = [];
      return out;
    },
  };
  return 'Watching';
})();
