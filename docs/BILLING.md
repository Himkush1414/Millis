# Payments with Google Play

**State on 2026-12-24: tested against a stand-in for Google, never against Google.** The native module compiles, and the release manifest has the billing permission and Billing Library 9.1.0. A real purchase needs the app in Play Console. Everything
marked *assumed* below is waiting for that. Until you add the licence key (step 3), a store build has an empty shop and cannot charge anyone.

## What is used

| | |
|---|---|
| Library | [`expo-iap`](https://github.com/hyodotdev/openiap) 6.8, one of the two that [Expo's guide](https://docs.expo.dev/guides/in-app-purchases/) lists. No account or server of a third party |
| Google Play Billing Library | 9.1.0, inside it. Google [requires 8 or later](https://developer.android.com/google/play/billing/deprecation-faq) since 2026-08-31, and takes 9 until 2028-08-31 |
| Expo Go | cannot do real billing. It gets the test shop |

| Build | Shop |
|---|---|
| Expo Go, `npx expo start`, `preview` APK | test shop: says so, charges nothing |
| `billing-test` APK | real Google Play, for your own test accounts |
| `production` AAB | real Google Play |
| web | nothing for sale |

## Set up Play Console

1. **Merchant account.** Play Console, Setup, Payments profile. Without it you cannot make paid products.
2. **App.** Create it (see `docs/RELEASE.md`) with the package `com.himkush1414.millis`.
3. **Licence key.** Monetise with Play, Monetisation setup, Licensing. Copy the long base64 text into `PLAY_LICENSE_KEY` in `src/engine/products.ts`.
   It is a public key, so it may be committed.
4. **Upload one build** to Internal testing (`docs/RELEASE.md`, steps 5 and 6). Google may not let you make products before a build with the billing permission is there.
5. **Products.** Monetise with Play, Products, One-time products, Create. The ids must be exactly these. They can never be changed or used again:

   | Product ID | Keys | Name (yours to choose) | Price (yours to choose) |
   |---|---|---|---|
   | `keys_1` | 1 | Single Key | placeholder: 0.99 USD |
   | `keys_5` | 5 | Key Ring | placeholder: 3.99 USD |
   | `keys_12` | 12 | Key Vault | placeholder: 7.99 USD |

   Give each one a "Buy" purchase option, set the price, and press **Activate**. The game shows the name and the price Google sends.
   How many keys a pack gives is in `src/engine/products.ts`, not in Play Console: keep the names honest.
6. **Test accounts.** Play Console, Setup, Licence testing: add your Google account. Its purchases are free and use test cards.
7. **Wait.** New products can take some hours to show up.

Menu names in Play Console change now and then. Search there for the word in bold.

## Test it on a phone

`eas build -p android --profile billing-test`, then install the APK. The phone must be signed in to Play with a licence tester's account.

| Do this | It must do this |
|---|---|
| Open Keys | your three packs, with your prices |
| Buy with "Test card, always approves" | keys arrive, once. The same pack can be bought again |
| Buy with "always declines" | a friendly message, no keys |
| Press back in Google's window | "Nothing was charged", no keys |
| Buy with "Slow test card, approves after a few minutes" | "Your payment is on its way". Minutes later, back on the menu, Milli says the keys came in |
| Buy with "Slow test card, declines" | no keys, ever |
| Turn on airplane mode, open Keys | a message and "Try again" |
| Buy, and force-stop the game at once | start it again: the keys are there, once |
| Play Console, Order management, some minutes later | no order refunded by itself. A refund after 3 minutes means that the purchase was not closed |

## How it works

`src/engine/purchase.ts` picks the shop. `src/engine/playShop.ts` talks to Google. `src/store/purchases.ts` connects it to the save.

1. **Check.** Google signs every purchase. `src/engine/playSignature.ts` checks the signature with the licence key, then that it is for this app, a known pack, and paid.
2. **Save.** The keys and the purchase token go into the save in one write.
3. **Consume.** Only then is Google told. This also acknowledges the purchase, and lets the player buy the pack again.

| Case | What happens |
|---|---|
| Crash or no network between 2 and 3 | the next start finds the purchase, sees its token in the save, and only consumes it |
| Crash between payment and 2 | the next start delivers it |
| The phone's storage is full | the purchase stays open until the keys are on the disk |
| Payment pending (cash, slow card) | no keys until it is paid, then they come by themselves |
| The check fails | no keys, and the purchase is not acknowledged, so Google refunds it within three days |
| "Missing keys you paid for?" in the shop | asks Google for everything unfinished |

Google remembers a pack only until it is consumed. So keys already delivered cannot be restored from Google: they live in the save. Android's backup can bring that to a new phone.

## The limit: no server

Google [recommends](https://developer.android.com/google/play/billing/security) checking purchases on your own server. This game has none, so the check runs on the player's phone.

- **It stops** forged purchase data and simple fake-store apps.
- **It does not stop** someone who changes the app itself, or edits the save on a rooted phone. They only cheat themselves: there is no leaderboard and no trade.
- **It cannot see** refunds. Someone who gets their money back keeps the keys.

A server becomes worth it if keys ever gain value between players, or if refunds are abused. It would take the purchase token, ask Google's `purchases.products.get`, and consume there.
In code, only `settleOnce` in `playShop.ts` would change.

## Assumed until step 7 works

- The purchase window opens, and Google's answers have the shape the library documents.
- The licence key from Play Console matches the signature (RSA with SHA-1, as Google has always done).
- Error codes arrive as the library lists them. An unknown one shows the general message, which promises nothing.
- Tax, prices in other countries and refunds behave as Google describes.
