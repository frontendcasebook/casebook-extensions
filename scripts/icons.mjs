import { readdir, readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch();
const page = await browser.newPage();
for (const name of await readdir('extensions')) {
  const svg = await readFile(`extensions/${name}/icon.svg`, 'utf8');
  for (const size of [16, 32, 48, 128]) {
    const art = size === 128 ? 96 : size;
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px">${svg.replace('<svg ', `<svg width="${art}" height="${art}" `)}</body>`);
    await page.screenshot({ path: `extensions/${name}/icons/${size}.png`, omitBackground: true });
  }
}
await browser.close();
