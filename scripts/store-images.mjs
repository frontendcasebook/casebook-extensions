import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const INK = '#2D2A3E';
const SAGE = '#7CA897';
const PAPER = '#FAFAF8';
const DEMO = (body) => `<!doctype html><meta name="viewport" content="width=device-width"><style>body{margin:0;padding:20px;font:17px/1.45 system-ui,sans-serif;color:${INK}}h2{margin:0 0 12px}ul{list-style:none;margin:0;padding:0}li{display:flex;gap:10px;padding:10px 0;border-bottom:1px solid #ddd}</style>${body}`;

const SHOTS = {
  'overflow-detective': [
    ['1-culprit', 'One click outlines what makes the page scroll sideways, and says why: here, an email with no place to break, in a row that won’t shrink.',
      DEMO('<h2>Team</h2><ul><li><b>Ann Lee</b><span>ann@example.com</span></li><li><b>Maria-Fernanda</b><span>mariafernanda.castellanosvillanueva@platformreliability.example.co.uk</span></li><li><b>Sam Ito</b><span>sam@example.com</span></li></ul>')],
    ['2-cut-text', 'It lists the boxes that cut text off with overflow: hidden. Click the button again to clear every outline.',
      DEMO('<h2>Orders</h2><ul><li><b>#1042</b><span style="width:150px;overflow:hidden;white-space:nowrap">Waiting for the warehouse to confirm the delivery slot</span></li><li><b>#1043</b><span>Shipped</span></li></ul>')],
    ['3-clean', 'No sideways scroll? It says so, at the width you are looking at. Nothing leaves the page: it runs only when you click it.',
      DEMO('<h2>Settings</h2><p>Text that wraps the way text should, at any width.</p><ul><li><b>Theme</b><span>Light</span></li><li><b>Language</b><span>English</span></li></ul>')],
  ],
};

const browser = await chromium.launch();
for (const [name, shots] of Object.entries(SHOTS)) {
  const out = `store/${name}`;
  await mkdir(out, { recursive: true });
  const { name: title } = JSON.parse(await readFile(`extensions/${name}/manifest.json`, 'utf8'));
  const icon = await readFile(`extensions/${name}/icon.svg`, 'utf8');
  const detector = await readFile(`extensions/${name}/detector.js`, 'utf8');
  for (const [file, caption, demo] of shots) {
    for (const [w, h, suffix] of [[1280, 800, ''], [800, 500, '-800x500']]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: w / 1280 });
      await page.setContent(`<body style="margin:0;width:1280px;height:800px;background:${PAPER};color:${INK};font-family:system-ui,sans-serif;display:flex;align-items:center;gap:72px;padding:0 88px;box-sizing:border-box">
        <iframe srcdoc="${demo.replaceAll('"', '&quot;')}" style="width:390px;height:700px;flex:none;border:2px solid ${INK};border-radius:28px;background:#fff"></iframe>
        <div><div style="width:88px;height:88px">${icon.replace('<svg ', '<svg width="88" height="88" ')}</div>
        <h1 style="font-size:52px;line-height:1.1;margin:24px 0 20px">${title}</h1>
        <p style="font-size:28px;line-height:1.4;margin:0;max-width:600px">${caption}</p></div></body>`);
      const frame = page.frames()[1];
      await frame.waitForLoadState();
      await frame.evaluate(detector);
      await page.screenshot({ path: `${out}/screenshot-${file}${suffix}.png` });
      await page.close();
    }
  }
  const page = await browser.newPage({ viewport: { width: 440, height: 280 } });
  await page.setContent(`<body style="margin:0;width:440px;height:280px;background:${SAGE};display:flex;align-items:center;gap:24px;padding:0 40px;box-sizing:border-box;font-family:system-ui,sans-serif"><div style="width:112px;height:112px;flex:none">${icon.replace('<svg ', '<svg width="112" height="112" ')}</div><b style="font-size:34px;line-height:1.15;color:${INK}">${title}</b></body>`);
  await page.screenshot({ path: `${out}/promo-440x280.png` });
  await page.setViewportSize({ width: 300, height: 300 });
  await page.setContent(`<body style="margin:0">${icon.replace('<svg ', '<svg width="300" height="300" ')}</body>`);
  await page.screenshot({ path: `${out}/logo-300x300.png`, omitBackground: true });
  await page.close();
}
await browser.close();
