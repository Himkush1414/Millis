/**
 * Photographs the running web app in headless Chromium, without any extra dependency
 * (Node's own WebSocket speaks to the browser). For reviews only: it is not a phone.
 *
 *   npx expo start --web --port 8097          (a dev build: it can open any level)
 *   node scripts/shots.mjs jobs.json out/     (several jobs run side by side)
 *
 * The `store` sizes come out at 1080 x 1920 and more, 9:16, as Google Play wants them.
 * Pictures are taken at 2x (3x for a store phone): at 1x the browser rounds letter positions and closes up word gaps.
 *
 * jobs.json is a list of { name, size, path, save?, steps? }. `save` is merged into the saved
 * progress. Steps run in order: { wait: ms } | { tap: "button label" } | { js: "code" } |
 * { swipe: [x0, y0, x1, y1] } | { shot: "suffix" } | { audit: true }. Without a shot step, one picture is taken at the end.
 *
 * An audit measures the screen as drawn: every button at least 44 px each way and named, no text
 * under 12 px, and with Reduce motion on, nothing that moves. scripts/a11y-jobs.json audits every
 * screen:  node scripts/shots.mjs scripts/a11y-jobs.json out/
 */
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';

const SIZES = { small: [360, 640], tall: [412, 915], tablet: [820, 1180], wide: [1280, 800], land: [915, 412], fold: [600, 850], store: [360, 640], store7: [600, 1067], store10: [800, 1422] };
const BASE = process.env.SHOTS_URL ?? 'http://localhost:8097';

// Build the bundle once before opening any page, so a cold dev server fails here and not in every tab.
const home = await (await fetch(BASE, { signal: AbortSignal.timeout(30000) })).text();
const bundle = /src="([^"]*bundle[^"]*)"/.exec(home)?.[1]?.replaceAll('&amp;', '&');
if (bundle) {
  const res = await fetch(new URL(bundle, BASE), { signal: AbortSignal.timeout(90000) });
  if (!res.ok) throw new Error(`the bundle does not build: ${(await res.text()).slice(0, 600)}`);
  await res.arrayBuffer();
}
const CHROME = process.env.CHROME ?? join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell');
const TABS = Number(process.env.SHOTS_TABS ?? 6);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const [jobsFile, out] = process.argv.slice(2);
const jobs = JSON.parse(readFileSync(jobsFile, 'utf8'));
mkdirSync(out, { recursive: true });

const profile = mkdtempSync(join(tmpdir(), 'millis-shots-'));
const chrome = spawn(CHROME, ['--no-sandbox', '--hide-scrollbars', '--mute-audio', '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const url = await new Promise((ok, no) => {
  let log = '';
  chrome.stderr.on('data', (d) => {
    log += d;
    const m = /DevTools listening on (ws:\S+)/.exec(log);
    if (m) ok(m[1]);
  });
  chrome.on('exit', () => no(new Error(`the browser did not start\n${log}`)));
});

const ws = new WebSocket(url);
await new Promise((ok) => ws.addEventListener('open', ok));
let id = 0;
const waiting = new Map();
const problems = [];
const nameOf = new Map();
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id) {
    const w = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) w?.no(new Error(m.error.message));
    else w?.ok(m.result);
  } else if (m.method === 'Runtime.exceptionThrown') {
    problems.push(`${nameOf.get(m.sessionId)}: ${m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text}`);
  }
});
const send = (method, params = {}, sessionId) => new Promise((ok, no) => {
  id += 1;
  waiting.set(id, { ok, no });
  ws.send(JSON.stringify({ id, method, params, sessionId }));
});

/** Runs inside the page. Returns a list of problems in plain words. */
async function audit(reduced) {
  const wrong = [];
  const seen = (e) => {
    const b = e.getBoundingClientRect();
    if (b.width < 1 || b.bottom <= 0 || b.top >= innerHeight || b.right <= 0 || b.left >= innerWidth) return null;
    for (let n = e; n && n !== document.body; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 0.05) return null;
    return b;
  };
  let buttons = 0;
  for (const e of document.querySelectorAll('[role=button],[role=switch],[role=slider],[role=tab]')) {
    const b = seen(e);
    if (!b) continue;
    buttons += 1;
    const name = (e.getAttribute('aria-label') ?? e.textContent).trim();
    if (!name) wrong.push(`a button without a name at ${Math.round(b.x)},${Math.round(b.y)}`);
    if (b.width < 43.5 || b.height < 43.5) wrong.push(`"${name.slice(0, 40)}" is only ${Math.round(b.width)} x ${Math.round(b.height)}`);
  }
  if (!buttons) wrong.push('no buttons found, so nothing was measured');
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const e = n.parentElement;
    if (!n.data.trim() || ['SCRIPT', 'STYLE'].includes(e.tagName) || !seen(e)) continue;
    let k = 1;
    for (let q = e; q; q = q.parentElement) k *= new DOMMatrix(getComputedStyle(q).transform === 'none' ? undefined : getComputedStyle(q).transform).a || 1;
    const px = parseFloat(getComputedStyle(e).fontSize) * Math.abs(k);
    if (px < 11.5) wrong.push(`text "${n.data.trim().slice(0, 30)}" is ${px.toFixed(1)} px`);
  }
  if (reduced) {
    const first = new Map([...document.querySelectorAll('*')].map((e) => [e, getComputedStyle(e).transform]));
    const moved = new Set();
    for (let i = 0; i < 8; i++) {
      await new Promise((ok) => setTimeout(ok, 130));
      for (const [e, t] of first) if (e.isConnected && getComputedStyle(e).transform !== t) moved.add(e);
    }
    const names = [...moved].map((e) => (e.closest('[aria-label]')?.getAttribute('aria-label') ?? e.textContent.trim().slice(0, 30)) || `an unnamed part, ${Math.round(e.getBoundingClientRect().width)} px wide`);
    for (const n of new Set(names)) wrong.push(`moves with Reduce motion on: ${n}`);
  }
  return wrong;
}

const queue = [...jobs];
let failed = 0;

async function run(job) {
  const [width, height] = SIZES[job.size ?? 'tall'];
  const { browserContextId } = await send('Target.createBrowserContext');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  nameOf.set(sessionId, job.name);
  const s = (m, p) => send(m, p, sessionId);
  const js = async (expression) => (await s('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  await s('Page.enable');
  await s('Runtime.enable');
  await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: job.size === 'store' ? 3 : 2, mobile: true });
  await s('Emulation.setTouchEmulationEnabled', { enabled: true });
  const save = { photoWarningAck: true, ...job.save };
  await s('Page.addScriptToEvaluateOnNewDocument', { source: `if (!localStorage.getItem('millis.save.v1')) localStorage.setItem('millis.save.v1', ${JSON.stringify(JSON.stringify(save))});` });
  await s('Page.navigate', { url: BASE + job.path });
  const until = async (test, what, ms = 20000) => {
    for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await js(test)) return;
    throw new Error(`${job.name}: gave up waiting for ${what}`);
  };
  await until(`document.querySelectorAll('#root *').length > 20`, 'the first screen');
  const shot = async (suffix = '') => {
    const { data } = await s('Page.captureScreenshot', { format: 'jpeg', quality: job.size?.startsWith('store') ? 92 : 80 });
    writeFileSync(join(out, `${job.name}${suffix}-${job.size ?? 'tall'}.jpg`), Buffer.from(data, 'base64'));
  };
  const steps = job.steps ?? [{ wait: 900 }];
  for (const step of steps) {
    if (step.wait) await sleep(step.wait);
    if (step.tap) {
      const find = `[...document.querySelectorAll('[role=button],[role=switch],[role=tab]')].find((e) => ((e.getAttribute('aria-label') ?? '') + ' ' + e.textContent).includes(${JSON.stringify(step.tap)}))`;
      await until(`!!${find}`, `"${step.tap}"`, 15000);
      const at = await js(`(() => { const r = ${find}.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
      await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
      await sleep(40);
      await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    if (step.swipe) {
      // Shares of the screen: from x, y to x, y, in eight moves.
      const [x0, y0, x1, y1] = step.swipe.map((v, i) => v * (i % 2 ? height : width));
      const at = (k) => [{ x: x0 + (x1 - x0) * k, y: y0 + (y1 - y0) * k }];
      await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(0) });
      for (let i = 1; i <= 8; i++) await s('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(i / 8) });
      await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
    if (step.js) await js(step.js);
    if (step.audit) {
      const wrong = await js(`(${audit})(${!!save.settings?.reduceMotion})`);
      for (const w of wrong ?? ['the audit did not run']) console.error(`${job.name}: ${w}`);
      if (!wrong || wrong.length) failed += 1;
    }
    if (step.shot !== undefined) await shot(step.shot);
  }
  if (!steps.some((x) => x.shot !== undefined)) await shot();
  await send('Target.disposeBrowserContext', { browserContextId });
}


await Promise.all(Array.from({ length: Math.min(TABS, jobs.length) }, async () => {
  for (let job = queue.shift(); job; job = queue.shift()) {
    try {
      await run(job);
    } catch (e) {
      failed += 1;
      console.error(e.message);
    }
  }
}));
for (const p of new Set(problems)) console.error('page error:', p.split('\n')[0]);
console.log(`${jobs.length - failed} of ${jobs.length} done`);
ws.close();
chrome.kill();
await new Promise((r) => chrome.on('exit', r));
rmSync(profile, { recursive: true, force: true });
process.exit(failed ? 1 : 0);
