# Data safety form

Play Console, App content, Data safety. Google's rules: [Data safety](https://support.google.com/googleplay/android-developer/answer/10787469), read 2026-12-24.

| Question | Answer |
|---|---|
| Does your app collect or share any of the required user data types? | **No** |
| Privacy policy | the link in `README.md`. It is required even with "No" |

With "No" the form skips the questions about encryption and deletion. The store page will then say "No data collected" and "No data shared with third parties".

## Why "No" is true

Google counts data as collected when the app sends it off the phone. Data that is used only on the phone does not count.

| Data | Where it goes |
|---|---|
| Progress, statistics, reaction times, settings | the save on the phone, nowhere else |
| Purchases | Google takes the payment. The game reads the purchase from Google Play **on the phone**, checks it there, and keeps the purchase code in the save. It is never sent to you or to anyone else |
| Android backup | made by Android, into the player's own account. You cannot see it. That this is not "collected" is how I read the rules: Google's page does not mention it |
| Crash reports and install figures | collected by Google Play itself, not by the game |

Checked in the code: the game has no analytics, ads, login or crash library, and makes no network request of its own. The one library that uses the network is Google Play Billing.
Its helper `expo-iap` could also check purchases on a server of its maker, `kit.openiap.dev`. That needs a key and a call, and the game has neither.

**The answer changes to "Yes" if you ever add** ads, analytics, crash reporting, accounts, cloud saves, a leaderboard, or a server that checks purchases (purchase history).

## Also under App content

| Form | Answer |
|---|---|
| Ads | No |
| App access | All of it is available without special access |
| Government app, financial features, health | No, none, none |
| Advertising ID | No. If Play Console says that the app has the permission `AD_ID`, stop and find out which library added it |
