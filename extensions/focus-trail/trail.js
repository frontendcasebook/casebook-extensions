(() => {
  const ID = 'casebook-focus-trail';
  const old = document.getElementById(ID);
  if (old) return void old.close();

  const MAX = 20000;
  const label = (el) => el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + [...el.classList].slice(0, 2).map((c) => `.${c}`).join('');
  const path = (el) => {
    const out = [];
    for (let p = el; p && p !== document.body && out.length < 3; p = p.parentElement) out.unshift(label(p));
    return out.join(' > ');
  };
  const name = (el) => {
    const t = (el.getAttribute('aria-label') || el.innerText || el.labels?.[0]?.innerText || el.getAttribute('alt') || el.getAttribute('placeholder') || el.getAttribute('title') || '').replace(/\s+/g, ' ').trim();
    const c = [...t];
    return c.length > 40 ? `${c.slice(0, 39).join('')}…` : t || label(el);
  };
  // HTML's integer parsing; values past 32 bits are invalid.
  const int = (raw) => {
    const m = raw === null ? null : /^[\t\n\f\r ]*([-+]?)(\d+)/.exec(raw);
    const n = m ? (m[1] === '-' ? -1 : 1) * Number(m[2]) : NaN;
    return Number.isNaN(n) || Math.abs(n) > 2147483647 ? null : n;
  };
  const skipped = (el) => el.closest('[inert]') || el.matches(':disabled') || !el.checkVisibility({ visibilityProperty: true });

  const NATIVE = 'a[href], area[href], button, input:not([type=hidden]), select, textarea, audio[controls], video[controls]';
  const all = [...document.body.querySelectorAll('*')].slice(0, MAX);
  let stops = [];
  for (const el of all) {
    if (/^(SCRIPT|STYLE|TEMPLATE|IFRAME)$/.test(el.tagName)) continue;
    const tabindex = int(el.getAttribute('tabindex'));
    const summary = el.tagName === 'SUMMARY' && el.parentElement?.tagName === 'DETAILS' && el.parentElement.querySelector(':scope > summary') === el;
    const native = el.matches(NATIVE) || summary || (el.isContentEditable && !el.parentElement?.isContentEditable);
    let scroller = false;
    if (tabindex === null && !native) {
      const s = getComputedStyle(el);
      scroller = /(auto|scroll)/.test(`${s.overflowX} ${s.overflowY}`) && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1);
      if (!scroller) continue;
    }
    if ((tabindex === null || tabindex >= 0) && !skipped(el)) stops.push({ el, tabindex, scroller });
  }
  // Chromium stops on a scroll box only when nothing inside it can take focus.
  stops = stops.filter((s) => !s.scroller || !stops.some((t) => t !== s && s.el.contains(t.el)));
  const forms = new Map();
  const groups = new Map();
  for (const s of stops) {
    if (s.el.type !== 'radio' || !s.el.name) continue;
    if (!forms.has(s.el.form)) forms.set(s.el.form, forms.size);
    const key = `${forms.get(s.el.form)}\u0000${s.el.name}`;
    groups.set(key, [...(groups.get(key) || []), s]);
  }
  for (const g of groups.values()) {
    const keep = g.find((s) => s.el.checked) ?? g[0];
    stops = stops.filter((s) => !g.includes(s) || s === keep);
  }
  stops = [...stops.filter((s) => s.tabindex > 0).sort((a, b) => a.tabindex - b.tabindex), ...stops.filter((s) => !(s.tabindex > 0))];

  const clear = (c) => c === 'transparent' || /^rgba\(.*,\s*0(\.0*)?\)$/.test(c) || /\/\s*0(\.0*)?\)$/.test(c);
  const LOOK = ['box-shadow', 'border-top-style', 'border-top-width', 'border-top-color', 'border-right-color', 'border-bottom-style', 'border-bottom-width', 'border-bottom-color', 'border-left-color', 'background-color', 'background-image', 'color', 'text-decoration-line', 'text-decoration-color', 'opacity', 'transform', 'translate', 'scale', 'filter', 'visibility', 'clip-path', 'animation-name', 'content'];
  const look = (els) =>
    els
      .filter(Boolean)
      .flatMap((e) =>
        [null, '::before', '::after'].map((p) => {
          const s = getComputedStyle(e, p);
          const ring = s.outlineStyle === 'none' || parseFloat(s.outlineWidth) === 0 || clear(s.outlineColor) ? 'none' : `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor} ${s.outlineOffset}`;
          return `${ring}|${LOOK.map((k) => s.getPropertyValue(k)).join('|')}`;
        }),
      )
      .join('\n');
  const parts = (el) => {
    const up = [];
    for (let p = el.parentElement; p && up.length < 3; p = p.parentElement) up.push(p);
    const next = el.nextElementSibling;
    return [[el], up, [next, next?.nextElementSibling, ...(el.labels || [])].filter((e) => e && !up.includes(e))];
  };
  const docW = document.documentElement.scrollWidth;
  const docH = document.documentElement.scrollHeight;
  const unseen = (el, r) => {
    if (Math.min(r.width, r.height) < 2) return 'it is smaller than 2px';
    const x = r.left + scrollX;
    const y = r.top + scrollY;
    if (x + r.width <= 0 || y + r.height <= 0 || x >= docW || y >= docH) return 'it is off the page';
    for (let p = el; p && p !== document.documentElement; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.display === 'contents') continue;
      if (Number(s.opacity) === 0) return `${p === el ? 'it has' : `${label(p)} has`} opacity: 0`;
      if (/inset\(\s*(50|100)%/.test(s.clipPath)) return `${label(p)} clips it away`;
      if (p !== el && /(hidden|clip)/.test(`${s.overflowX} ${s.overflowY}`)) {
        const q = p.getBoundingClientRect();
        if (r.right <= q.left || r.left >= q.right || r.bottom <= q.top || r.top >= q.bottom) return `${label(p)} cuts it off with overflow: hidden`;
      }
    }
    return '';
  };

  const was = document.activeElement;
  const seen = stops.map(({ el }, k) => {
    document.activeElement?.blur?.();
    const groups = parts(el);
    const before = groups.map(look);
    const r0 = el.getBoundingClientRect();
    el.focus({ preventScroll: true, focusVisible: true });
    const took = document.activeElement === el;
    const after = groups.map(look);
    const r = el.getBoundingClientRect();
    el.blur();
    const changed = after.map((a, i) => a !== before[i]);
    const moved = r.x !== r0.x || r.y !== r0.y || r.width !== r0.width || r.height !== r0.height;
    const lost = unseen(el, r);
    const shows = lost ? changed[1] || changed[2] : moved || changed.some(Boolean);
    return { n: k + 1, el, box: { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height }, took, lost, shows };
  });

  const WHY = {
    tabindex: (a, b) => `tabindex="${(a.el.tabIndex > 0 ? a : b).el.getAttribute('tabindex')}" on ${label((a.el.tabIndex > 0 ? a : b).el)} puts it ahead of the page's order. Remove the positive tabindex and move the element in the HTML instead.`,
    order: () => 'CSS order moves it on screen but not in the Tab order. Move it in the HTML instead.',
    reverse: () => 'flex-direction: row-reverse or column-reverse shows the items backwards, while Tab follows the HTML.',
    'wrap-reverse': () => 'flex-wrap: wrap-reverse stacks the lines backwards, while Tab follows the HTML.',
    grid: () => 'Grid placement (grid-row, grid-column or grid-area) puts it somewhere else on screen than in the HTML.',
    dense: () => 'grid-auto-flow: dense fills gaps with later items, so they show before earlier ones.',
    positioned: () => 'position: absolute or fixed shows it away from where it sits in the HTML.',
    float: () => 'float shows it away from where it sits in the HTML.',
    moved: () => 'A transform shows it away from where it sits in the HTML.',
    '': () => 'The HTML order and the layout disagree here.',
  };
  const cause = (a, b) => {
    if (a.el.tabIndex > 0 || b.el.tabIndex > 0) return 'tabindex';
    const up = [];
    for (let p = a.el; p; p = p.parentElement) up.push(p);
    let cb = b.el;
    while (cb.parentElement && !up.includes(cb.parentElement)) cb = cb.parentElement;
    const root = cb.parentElement;
    const ca = up[up.indexOf(root) - 1];
    if (!root || !ca || ca === cb) return '';
    const s = getComputedStyle(root);
    const [sa, sb] = [ca, cb].map((e) => getComputedStyle(e));
    if (/flex|grid/.test(s.display)) {
      if (sa.order !== sb.order) return 'order';
      if (/flex/.test(s.display) && /reverse/.test(s.flexDirection)) return 'reverse';
      if (/flex/.test(s.display) && s.flexWrap === 'wrap-reverse') return 'wrap-reverse';
      if (/grid/.test(s.display) && [sa, sb].some((x) => x.gridRowStart !== 'auto' || x.gridColumnStart !== 'auto')) return 'grid';
      if (/grid/.test(s.display) && /dense/.test(s.gridAutoFlow)) return 'dense';
    }
    const chain = [...up.slice(0, up.indexOf(root))];
    for (let p = b.el; p !== root; p = p.parentElement) chain.push(p);
    const styles = chain.map((e) => getComputedStyle(e));
    if (styles.some((x) => /absolute|fixed/.test(x.position))) return 'positioned';
    if (styles.some((x) => x.float !== 'none')) return 'float';
    if (styles.some((x) => x.transform !== 'none' || (x.translate || 'none') !== 'none')) return 'moved';
    return '';
  };
  // Same line: the boxes share half the shorter one's height.
  const shown = seen.filter((s) => !s.lost);
  const jumps = [];
  for (let k = 1; k < shown.length; k++) {
    const [a, b] = [shown[k - 1], shown[k]];
    const rtl = getComputedStyle(b.el).direction === 'rtl';
    const overlap = Math.min(a.box.y + a.box.h, b.box.y + b.box.h) - Math.max(a.box.y, b.box.y);
    let way = '';
    if (overlap >= 0.5 * Math.min(a.box.h, b.box.h)) {
      if (rtl ? b.box.x >= a.box.x + a.box.w - 4 : b.box.x + b.box.w <= a.box.x + 4) way = rtl ? 'right' : 'left';
    } else if (b.box.y + b.box.h <= a.box.y + 4 && (rtl ? b.box.x + b.box.w > a.box.x + 4 : b.box.x < a.box.x + a.box.w - 4)) way = 'up';
    if (way) jumps.push({ a, b, way, cause: cause(a, b) });
  }
  const hidden = seen.filter((s) => s.took && s.lost && !s.shows);
  const bare = seen.filter((s) => s.took && !s.lost && !s.shows);

  const layer = document.createElement('div');
  layer.id = ID;
  layer.style.cssText = 'all:initial;position:absolute;left:0;top:0;width:0;height:0;z-index:2147483647';
  const mark = (s, color, dashed) => {
    const x = Math.max(0, Math.min(s.box.x, docW - 24));
    const y = Math.max(0, Math.min(s.box.y, docH - 20));
    const frame = document.createElement('div');
    frame.style.cssText = `position:absolute;pointer-events:none;left:${x}px;top:${y}px;width:${Math.max(s.box.w, 4)}px;height:${Math.max(s.box.h, 4)}px;box-sizing:border-box;border:3px ${dashed ? 'dashed' : 'solid'} ${color};border-radius:3px`;
    const badge = document.createElement('span');
    badge.textContent = String(s.n);
    badge.style.cssText = `position:absolute;pointer-events:none;left:${x}px;top:${Math.max(0, y - 12)}px;min-width:22px;height:22px;padding:0 5px;box-sizing:border-box;border-radius:11px;font:700 13px/22px system-ui,sans-serif;text-align:center;color:#fff;background:${color};box-shadow:0 0 0 2px #fff`;
    layer.append(frame, badge);
  };
  for (const s of new Set(jumps.flatMap((j) => [j.a, j.b]))) mark(s, '#5B3CC4', false);
  for (const s of [...hidden, ...bare]) mark(s, '#D4003B', true);

  const box = document.createElement('div');
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', 'Focus Trail');
  box.style.cssText = 'position:fixed;inset:auto 8px 8px;max-height:45vh;overflow:auto;padding:12px;border:2px solid;border-radius:8px;background:Canvas;color:CanvasText;font:14px/1.45 system-ui,sans-serif;overflow-wrap:anywhere';
  const line = (text) => {
    const p = document.createElement('p');
    p.style.cssText = 'margin:0 0 8px';
    p.textContent = text;
    box.append(p);
  };
  const times = (n, one, many) => `${n.toLocaleString()} ${n === 1 ? one : many}`;
  line(
    `${times(stops.length, 'tab stop', 'tab stops')}. ` +
      (jumps.length ? `Tab jumps against the reading order ${times(jumps.length, 'time', 'times')}. ` : 'Tab follows the reading order. ') +
      (hidden.length + bare.length ? `${times(hidden.length + bare.length, 'stop shows', 'stops show')} nothing when it has focus.` : 'Every stop shows when it has focus.'),
  );
  if (all.length >= MAX) line(`Only the first ${MAX.toLocaleString()} elements were checked.`);
  for (const j of jumps.slice(0, 5)) line(`Tab ${j.a.n} → ${j.b.n} goes ${j.way}, from "${name(j.a.el)}" to "${name(j.b.el)}". ${WHY[j.cause](j.a, j.b)}`);
  for (const s of bare.slice(0, 5)) line(`Tab ${s.n}, "${name(s.el)}" (${path(s.el)}): nothing on screen changes when it has focus.`);
  if (bare.length) {
    line('For these, give :focus-visible an outline, or a box-shadow where the outline is turned off. ');
    const a = document.createElement('a');
    a.href = 'https://frontendcasebook.com/focus-visible-not-outline-none/';
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Why outline: none hides the focus';
    box.lastChild.append(a);
  }
  for (const s of hidden.slice(0, 5)) line(`Tab ${s.n}, "${name(s.el)}" (${path(s.el)}): focus lands on something nobody can see, because ${s.lost}.`);
  if (hidden.length) line('Show these when they have focus, or take them out of the Tab order.');
  if (jumps.length > 5 || bare.length > 5 || hidden.length > 5) line('The rest are in the console.');
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.style.cssText = 'font:inherit;min-height:44px;padding:0 16px';
  layer.close = () => {
    layer.remove();
    if (was && was !== document.body && was.isConnected) was.focus({ preventScroll: true });
  };
  close.onclick = layer.close;
  box.append(close);
  layer.append(box);
  document.documentElement.append(layer);
  close.focus({ preventScroll: true });
  console.table([
    ...jumps.map((j) => ({ kind: `jump ${j.way}`, tab: `${j.a.n} → ${j.b.n}`, element: path(j.b.el), cause: j.cause || 'layout' })),
    ...bare.map((s) => ({ kind: 'no focus ring', tab: String(s.n), element: path(s.el), cause: '' })),
    ...hidden.map((s) => ({ kind: 'focus not visible', tab: String(s.n), element: path(s.el), cause: s.lost })),
  ]);
})();
