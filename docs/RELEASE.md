# Release

How a build for Google Play is made, what Google asks for, and what only you can do. Rules checked on 2026-12-24.
Billing has its own page: `docs/BILLING.md`. Store texts and forms: `docs/store/`.

## Builds

| Profile | Makes | For | Shop |
|---|---|---|---|
| `preview` | APK | installing on your own phone | test shop, charges nothing |
| `billing-test` | APK | trying real payments with a test account | Google Play |
| `production` | AAB | Google Play, which takes nothing else for a new app | Google Play |

- `versionCode` is counted by EAS (`appVersionSource: remote`, `autoIncrement`). Do not add it to `app.config.ts`: it would be ignored.
- `version` (1.0.0) is what players see. Raise it by hand in `app.config.ts`.
- `scripts/check-release.mjs` runs with every check. It fails if a permission appears, if production could get the test shop, or if the target API is too low.

## What Google Play asks for

| Rule | Needed | Here | State |
|---|---|---|---|
| [Target API](https://developer.android.com/google/play/requirements/target-sdk) | 36 for new apps since 2026-08-31 | 36, from React Native 0.88 | seen in the merged release manifest |
| [16 KB pages](https://developer.android.com/guide/practices/page-sizes) | every 64-bit library | React Native 0.77 and later, uncompressed libraries | the 20 prebuilt libraries were checked and are aligned. The modules compiled from source ask for it. A finished AAB still has to prove it, see below |
| Format | AAB | `production` profile | configured, never built |
| [Billing Library](https://developer.android.com/google/play/billing/deprecation-faq) | 8 or later since 2026-08-31 | 9.1.0, inside `expo-iap` | seen in the merged release manifest |
| [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469) | the form and a privacy policy link, even if nothing is collected | texts in `docs/store/` | you fill it in |
| Content rating | the questionnaire | answers in `docs/store/` | you fill it in |
| [Testing](https://support.google.com/googleplay/android-developer/answer/14151465) | personal accounts made after 2023-11-13: 12 testers opted in for 14 days in a row | | you |

## Permissions

The game asks for `VIBRATE`, `MODIFY_AUDIO_SETTINGS` and Google Play's `BILLING`. Libraries add `INTERNET` and `ACCESS_NETWORK_STATE`
(billing) and `WAKE_LOCK` (Android's audio player). Android asks the player about none of them. The game itself sends nothing.
Microphone, storage and "draw over other apps" come with Expo's template and libraries, and are blocked.

`allowBackup` is on: Android may copy the save to the player's own Google account, which is what brings progress and keys to a new phone. The privacy policy says so.

## By hand, in this order

1. **Token.** Make a new GitHub token, put it in `.env`, delete the old one on GitHub.
2. **Expo.** `npm install -g eas-cli`, `eas login`, then `eas init` in this folder. The config is code, so EAS cannot write to it: copy the line it prints
   (`extra: { eas: { projectId: '...' } }`) into `app.config.ts`. The id is not a secret.
3. **Phone test.** `eas build -p android --profile preview`, install the APK, play a full run. It is shrunk by R8 like the real one, so
   a crash that Expo Go does not have would show here.
4. **Play Console.** Make the account and the app: name Millis, game, free. The package name is fixed for ever by the first upload.
5. **First AAB.** `eas build -p android --profile production`. Let EAS make the upload key, and keep Play App Signing on. Save a copy of the key with `eas credentials`.
6. **Upload by hand** to Internal testing. Google only accepts later uploads from a tool (`eas submit`), which needs a service account key. Never commit that key.
7. **Check 16 KB.** Play Console, App bundle explorer, the new version: it must say it supports 16 KB. Or on a computer:
   `bundletool dump config --bundle=app.aab | grep alignment` should print `PAGE_ALIGNMENT_16K`.
8. **Payments.** Follow `docs/BILLING.md`.
9. **Forms.** Store listing, data safety, content rating, privacy policy link, target audience, ads (none): copy from `docs/store/`.
10. **Closed test** with 12 people for 14 days if your account needs it, then apply for production.
