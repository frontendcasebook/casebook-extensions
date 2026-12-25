import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';

// Chrome needs service_worker; Firefox uses the scripts key beside it.
const EXPECTED = new Set(['BACKGROUND_SERVICE_WORKER_IGNORED']);
let failed = 0;
for (const name of readdirSync('extensions')) {
  let out;
  try {
    out = execFileSync('npx', ['web-ext', 'lint', '-s', `extensions/${name}`, '--output', 'json'], { encoding: 'utf8' });
  } catch (e) {
    out = e.stdout;
  }
  const r = JSON.parse(out);
  const left = [...r.errors, ...r.warnings, ...r.notices].filter((m) => !EXPECTED.has(m.code));
  for (const m of left) console.log(`${name}: ${m._type} ${m.code} ${m.message} ${m.file ?? ''}`);
  console.log(`${name}: ${left.length ? `${left.length} problem(s)` : 'clean'}`);
  failed += left.length;
}
process.exit(failed ? 1 : 0);
