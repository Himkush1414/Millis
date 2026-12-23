/**
 * Reads a production web export and fails if anything unfinished, secret or too heavy is in it.
 *   node scripts/check-production.mjs dist
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const root = process.argv[2] ?? 'dist';
const files = readdirSync(root, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
const scripts = files.filter((f) => f.endsWith('.js'));
if (scripts.length === 0) {
  console.error(`No JavaScript in ${root}. Run the web export first.`);
  process.exit(1);
}

/** Text that must never reach a player, and what it would mean. */
const FORBIDDEN = [
  [/__millis\b/, 'the test hook'],
  [/Debug fail|Developer tools|Audition/, 'a developer screen'],
  [/Test shop|MOCK-|\$\d+\.\d\d/, 'the test shop or a price nobody charges'],
  [/lorem ipsum|\bTODO\b|\bFIXME\b|\bTBD\b|coming soon|placeholder text/i, 'unfinished text'],
  [/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}|-----BEGIN [A-Z ]*PRIVATE KEY/, 'a secret'],
];
/** Budgets with some room above today's size. Raise one only on purpose. */
const BUDGET = { jsGzipKB: 720, totalMB: 15, fileMB: 1.5 };

const problems = [];
let gzip = 0;
let total = 0;
for (const f of files) {
  const size = statSync(f).size;
  total += size;
  if (size > BUDGET.fileMB * 1e6) problems.push(`${relative(root, f)} is ${(size / 1e6).toFixed(1)} MB (limit ${BUDGET.fileMB})`);
}
for (const f of scripts) {
  const code = readFileSync(f, 'utf8');
  gzip += gzipSync(code).length;
  for (const [pattern, what] of FORBIDDEN) {
    const m = pattern.exec(code);
    // Never print a secret, only where it is.
    if (m) problems.push(`${relative(root, f)} contains ${what}${what === 'a secret' ? '' : `: "${m[0]}"`}`);
  }
}
const js = Math.round(gzip / 1000);
if (js > BUDGET.jsGzipKB) problems.push(`JavaScript is ${js} KB gzipped (limit ${BUDGET.jsGzipKB})`);
if (total > BUDGET.totalMB * 1e6) problems.push(`the export is ${(total / 1e6).toFixed(1)} MB (limit ${BUDGET.totalMB})`);

console.log(`${files.length} files, ${(total / 1e6).toFixed(1)} MB, JavaScript ${js} KB gzipped`);
if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
