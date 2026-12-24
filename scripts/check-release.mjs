/**
 * Checks what a Play Store build would be made from: the app config, the EAS profiles, the Android
 * versions React Native builds with, and the icons. Reads files only. Why: docs/RELEASE.md.
 *   node scripts/check-release.mjs
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

/** Google Play since 2026-08-31. Raise it when Google does. */
const MIN_TARGET_API = 36;
/** All the game asks for. The second one comes with expo-audio. */
const ALLOWED = ['android.permission.VIBRATE', 'android.permission.MODIFY_AUDIO_SETTINGS'];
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
want(!production.env?.EXPO_PUBLIC_TEST_SHOP && !production.extends, 'production could get the test shop');
let refused = false;
try {
  evalConfig({ EAS_BUILD_PROFILE: 'production', EXPO_PUBLIC_TEST_SHOP: '1' });
} catch {
  refused = true;
}
want(refused, 'a production build with the test shop is not refused');

const versions = readFileSync('node_modules/react-native/gradle/libs.versions.toml', 'utf8');
const target = Number(/^targetSdk = "(\d+)"/m.exec(versions)?.[1]);
want(target >= MIN_TARGET_API, `React Native targets API ${target}, Play wants ${MIN_TARGET_API}`);

for (const file of [app.icon, android.adaptiveIcon.foregroundImage, android.adaptiveIcon.backgroundImage, android.adaptiveIcon.monochromeImage]) {
  const png = readFileSync(file);
  want(png.readUInt32BE(16) === 1024 && png.readUInt32BE(20) === 1024, `${file} is not 1024 by 1024`);
}

if (problems.length) {
  console.error(problems.map((p) => `✗ ${p}`).join('\n'));
  process.exit(1);
}
console.log(`release ok: ${android.package} ${app.version}, target API ${target}`);
