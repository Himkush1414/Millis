/**
 * Checks what a Play Store build would be made from: the app config, the EAS profiles, the Android
 * versions React Native builds with, and the icons. Reads files only. Why: docs/RELEASE.md.
 *   node scripts/check-release.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { privacyPage } from './generate-store.mjs';

/** Google Play since 2026-08-31. Raise it when Google does. */
const MIN_TARGET_API = 36;
/** All the game asks for. The second comes with expo-audio, the third with expo-iap. */
const ALLOWED = ['android.permission.VIBRATE', 'android.permission.MODIFY_AUDIO_SETTINGS', 'com.android.vending.BILLING'];
const BLOCKED = ['RECORD_AUDIO', 'SYSTEM_ALERT_WINDOW', 'READ_EXTERNAL_STORAGE', 'WRITE_EXTERNAL_STORAGE'];

const problems = [];
const want = (ok, text) => { if (!ok) problems.push(text); };
const evalConfig = (env = {}) => JSON.parse(execFileSync(process.execPath, ['node_modules/expo/bin/cli', 'config', '--json', '--type', 'public'], { env: { ...process.env, EXPO_NO_TELEMETRY: '1', ...env }, stdio: ['ignore', 'pipe', 'pipe'] }));

const app = evalConfig();
const { android } = app;
want(android.package === 'com.himkush1414.millis', `the package is ${android.package}. It can never change once the app is on Play`);
want(/^\d+\.\d+\.\d+$/.test(app.version), `the version is ${app.version}`);
want(android.versionCode === undefined, 'versionCode is in the app config, but EAS counts it');
const asked = android.permissions.filter((p) => !android.blockedPermissions.includes(p) && !ALLOWED.includes(p));
want(asked.length === 0, `new permissions: ${asked}`);
for (const p of BLOCKED) want(android.blockedPermissions?.includes(`android.permission.${p}`), `${p} is not blocked`);

const eas = JSON.parse(readFileSync('eas.json', 'utf8'));
const { preview, production } = eas.build;
want(eas.cli.appVersionSource === 'remote' && production.autoIncrement === true, 'production builds do not count versionCode up');
want(production.android.buildType === 'app-bundle', 'production does not build an AAB');
want(preview.android.buildType === 'apk', 'preview does not build an APK');
for (const [name, b] of Object.entries(eas.build)) want(name === 'preview' || (!b.env?.EXPO_PUBLIC_TEST_SHOP && !b.extends), `${name} could get the test shop`);
let refused = false;
try {
  evalConfig({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_TEST_SHOP: '1' });
} catch {
  refused = true;
}
want(refused, 'a production build with the test shop is not refused');

// The shop must sell with a Billing Library that Google accepts, for the app that is really built.
const MIN_BILLING = 8;
const openiap = JSON.parse(readFileSync('node_modules/expo-iap/openiap-versions.json', 'utf8')).google;
const KNOWN_BILLING = { '4.5.0': '9.1.0' }; // openiap-google's own dependency list on Maven Central
want(Number.parseInt(KNOWN_BILLING[openiap] ?? '0', 10) >= MIN_BILLING, `look up which Billing Library openiap-google ${openiap} uses, and add it to KNOWN_BILLING`);
const products = readFileSync('src/engine/products.ts', 'utf8');
want(products.includes(`PACKAGE_NAME = '${android.package}'`), 'the shop checks purchases for another package');
const licence = /PLAY_LICENSE_KEY = '([^']*)'/.exec(products)?.[1];
want(licence === '' || /^MII[A-Za-z0-9+/=]{300,}$/.test(licence ?? ''), 'PLAY_LICENSE_KEY is not a licence key');

const versions = readFileSync('node_modules/react-native/gradle/libs.versions.toml', 'utf8');
const target = Number(/^targetSdk = "(\d+)"/m.exec(versions)?.[1]);
want(target >= MIN_TARGET_API, `React Native targets API ${target}, Play wants ${MIN_TARGET_API}`);

for (const file of [app.icon, android.adaptiveIcon.foregroundImage, android.adaptiveIcon.backgroundImage, android.adaptiveIcon.monochromeImage]) {
  const png = readFileSync(file);
  want(png.readUInt32BE(16) === 1024 && png.readUInt32BE(20) === 1024, `${file} is not 1024 by 1024`);
}

// The store page: Google's limits, words it rejects, and one privacy policy instead of two.
for (const [name, max] of [['title', 30], ['short', 80], ['full', 4000]]) {
  const text = readFileSync(`docs/store/listing/${name}.txt`, 'utf8').trim();
  want(text.length > 0 && text.length <= max, `docs/store/listing/${name}.txt has ${text.length} characters, the limit is ${max}`);
  if (name !== 'full') want(!/\b(best|free|top|no\.? ?1|#1|new|sale)\b/i.test(text), `docs/store/listing/${name}.txt has a word Google does not allow there`);
}
want(readFileSync('docs/privacy/index.html', 'utf8') === privacyPage(), 'docs/privacy/index.html is not the policy in the game. Run node scripts/generate-store.mjs --privacy');
const picture = (file) => { const b = readFileSync(file); return [b.readUInt32BE(16), b.readUInt32BE(20), b[25], b.length]; };
const [iw, ih, , ibytes] = picture('docs/store/graphics/icon-512.png');
want(iw === 512 && ih === 512 && ibytes <= 1024 * 1024, 'the store icon must be 512 x 512 and at most 1 MB');
const [fw, fh, kind] = picture('docs/store/graphics/feature.png');
want(fw === 1024 && fh === 500 && kind === 2, 'the feature graphic must be 1024 x 500 without transparency');
const phone = existsSync('docs/store/graphics/phone') ? readdirSync('docs/store/graphics/phone').filter((f) => f.endsWith('.jpg')) : [];
want(phone.length >= 2 && phone.length <= 8, `Google takes 2 to 8 phone screenshots, not ${phone.length}`);

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(`release ok: ${android.package} ${app.version}, target API ${target}, Billing ${KNOWN_BILLING[openiap]}, ${licence ? 'shop open' : 'shop closed until PLAY_LICENSE_KEY is set'}`);
