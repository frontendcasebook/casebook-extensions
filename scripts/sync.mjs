import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const lib = new URL('../node_modules/@frontendcasebook/layout-lint/lib/', import.meta.url);
const read = (f) => readFile(new URL(f, lib), 'utf8');
const explain = new URL('../node_modules/@frontendcasebook/explain/lib/', import.meta.url);
const plain = (src) => src.replace(/^import .*\n/gm, '').replace(/^export /gm, '').trim();

export async function overflowDetective() {
  const detective = (await read('overflow-detective.mjs')).replace(/\nexport function bookmarklet\(\)[\s\S]*$/, '');
  return `(() => {\n${plain(await read('overflow.mjs'))}\n\n${plain(detective)}\n\ndetective(probe, explainOverflow, WHY);\n})();\n`;
}

export async function worstCase() {
  const body = (await readFile(new URL('../src/worst-case-rewrite.js', import.meta.url), 'utf8')).trim();
  return `(() => {\nconst VARIANT = sessionStorage.getItem('casebook-worst-case');\nif (!VARIANT) return;\n\n${plain(await read('fixtures.mjs'))}\n\n${body}\n})();\n`;
}

export async function worstCaseVariants() {
  const { worstCases } = await import(new URL('fixtures.mjs', lib));
  return `${JSON.stringify(worstCases({}).map(({ name, about }) => ({ name, about })), null, 2)}\n`;
}

export const consoleMatcher = () => readFile(new URL('errors.mjs', explain), 'utf8');

export async function consoleAtlas() {
  const { errors, signatures } = JSON.parse(await readFile(new URL('cases.json', explain), 'utf8'));
  return `export default ${JSON.stringify({ errors, signatures }, null, 2)};\n`;
}

export const FILES = {
  'extensions/overflow-detective/detector.js': overflowDetective,
  'extensions/worst-case/worst-case.js': worstCase,
  'extensions/worst-case/variants.json': worstCaseVariants,
  'extensions/console-coach/errors.js': consoleMatcher,
  'extensions/console-coach/atlas.js': consoleAtlas,
};

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const [file, make] of Object.entries(FILES)) await writeFile(new URL(`../${file}`, import.meta.url), await make());
  console.log(`Wrote ${Object.keys(FILES).join(', ')}`);
}
