import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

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
  const manifest = JSON.parse(readFileSync(`extensions/${name}/manifest.json`, 'utf8'));
  // DevTools panels are desktop only; web-ext lints them for Android anyway.
  const desktop = manifest.devtools_page ? ['KEY_FIREFOX_ANDROID_UNSUPPORTED_BY_MIN_VERSION'] : [];
  const left = [...r.errors, ...r.warnings, ...r.notices].filter((m) => !EXPECTED.has(m.code) && !desktop.includes(m.code));
  if (manifest.devtools_page && manifest.browser_specific_settings?.gecko_android) left.push({ _type: 'error', code: 'DEVTOOLS_ON_ANDROID', message: 'A DevTools panel must not declare gecko_android.' });
  for (const m of left) console.log(`${name}: ${m._type} ${m.code} ${m.message} ${m.file ?? ''}`);
  console.log(`${name}: ${left.length ? `${left.length} problem(s)` : 'clean'}`);
  failed += left.length;
}
process.exit(failed ? 1 : 0);
