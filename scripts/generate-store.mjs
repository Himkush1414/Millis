#!/usr/bin/env node
/**
 * Makes what the Play Store page needs, from what the game already has:
 *   docs/store/graphics/icon-512.png       store icon
 *   docs/store/graphics/feature.png        feature graphic, 1024 x 500, no transparency
 *   docs/privacy/index.html                the privacy policy as a web page, from src/engine/privacy.ts
 *
 *   node scripts/generate-store.mjs [--privacy]   only the web page
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRIVACY, PRIVACY_DATE } from '../src/engine/privacy.ts';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const safe = (t) => t.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

export const privacyPage = () => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Millis: privacy policy</title>
<style>
  body { margin: 0; background: #12103a; color: #c9d0f5; font: 17px/1.6 system-ui, sans-serif; }
  main { max-width: 42rem; margin: 0 auto; padding: 2.5rem 1.25rem 4rem; }
  h1, h2 { color: #fff; line-height: 1.25; }
  h2 { margin-top: 2rem; font-size: 1.2rem; }
  li { margin: .4rem 0; }
</style>
</head>
<body>
<main>
<h1>Millis: privacy policy</h1>
<p>For the game Millis (com.himkush1414.millis) by Himkush1414. Valid from ${PRIVACY_DATE}.</p>
${PRIVACY.map((p) => `<h2>${safe(p.title)}</h2>\n<p>${safe(p.text)}</p>${p.list ? `\n<ul>\n${p.list.map((l) => `<li>${safe(l)}</li>`).join('\n')}\n</ul>` : ''}`).join('\n')}
</main>
</body>
</html>
`;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  mkdirSync(join(ROOT, 'docs/privacy'), { recursive: true });
  writeFileSync(join(ROOT, 'docs/privacy/index.html'), privacyPage());
  if (!process.argv.includes('--privacy')) {
    mkdirSync(join(ROOT, 'docs/store/graphics'), { recursive: true });
    execFileSync(process.execPath, [join(ROOT, 'scripts/generate-assets.mjs'), '--store'], { stdio: 'inherit' });
  }
}
