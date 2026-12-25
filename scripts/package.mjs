import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

mkdirSync('dist', { recursive: true });
for (const name of readdirSync('extensions')) {
  const { version } = JSON.parse(readFileSync(`extensions/${name}/manifest.json`, 'utf8'));
  const zip = resolve(`dist/${name}-${version}.zip`);
  rmSync(zip, { force: true });
  execFileSync('zip', ['-qrX', zip, '.', '-x', 'icon.svg', '.DS_Store'], { cwd: `extensions/${name}` });
  console.log(`dist/${name}-${version}.zip`);
}
const source = resolve('dist/casebook-extensions-source.zip');
rmSync(source, { force: true });
execFileSync('git', ['archive', '--format=zip', '-o', source, 'HEAD']);
console.log('dist/casebook-extensions-source.zip (for reviewers who ask for source code)');
