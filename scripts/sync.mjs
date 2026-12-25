import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const lib = new URL('../node_modules/@frontendcasebook/layout-lint/lib/', import.meta.url);
const read = (f) => readFile(new URL(f, lib), 'utf8');
const plain = (src) => src.replace(/^import .*\n/gm, '').replace(/^export /gm, '').trim();

export async function overflowDetective() {
  const detective = (await read('overflow-detective.mjs')).replace(/\nexport function bookmarklet\(\)[\s\S]*$/, '');
  return `(() => {\n${plain(await read('overflow.mjs'))}\n\n${plain(detective)}\n\ndetective(probe, explainOverflow, WHY);\n})();\n`;
}

export const FILES = { 'extensions/overflow-detective/detector.js': overflowDetective };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, make] of Object.entries(FILES)) await writeFile(new URL(`../${file}`, import.meta.url), await make());
  console.log(`Wrote ${Object.keys(FILES).join(', ')}`);
}
