/**
 * The privacy policy: the one source for the screen in the game and for docs/privacy/index.html
 * (node scripts/generate-store.mjs). If the game starts to store or send anything else, change it here first.
 */
export const PRIVACY_DATE = '24 December 2026';

export const PRIVACY: readonly { title: string; text: string; list?: readonly string[] }[] = [
  {
    title: 'The short version',
    text: 'Millis is an offline game. It has no accounts, no ads, no analytics and no server. It never sends the developer any data about you or how you play.',
  },
  {
    title: 'What is stored on your device',
    text: 'The game keeps one save file in its own private storage, so that you can carry on where you stopped. It contains:',
    list: [
      'Progress: the highest level you reached and cleared, your keys, the characters and titles you unlocked, and how often you tried each level.',
      'Statistics: runs, cleared levels, reactions, mistakes and why they happened, revives, keys bought, play time, and your best and average reaction times, in total and for each game.',
      'Settings: sound, vibration, flashing, motion and other options, and that you have seen the safety notice.',
      'The date of your first start.',
      'If you buy keys: the purchase codes that Google Play gives the game, at most the last 50, so that no purchase is lost or counted twice.',
    ],
  },
  {
    title: 'A damaged save',
    text: 'If the save file cannot be read, the game keeps a copy of it on your device and starts a new one. That copy never leaves your device either.',
  },
  {
    title: 'Purchases',
    text: 'You can buy keys with Google Play. Google handles the payment. The game never sees your name, email address or card. It receives from Google which pack you bought, an order number, the time and a purchase code, and checks them on your device. They are not sent to the developer. Google\'s own privacy policy applies to the payment.',
  },
  {
    title: 'Backups',
    text: 'If backup is turned on in your Android settings, Android may include the save file in the backup in your own Google account, so that you can continue on a new phone. The developer cannot see that backup. You can turn it off in your Android settings.',
  },
  {
    title: 'Permissions',
    text: 'The game can vibrate, adjust its audio, keep the phone awake while sound plays, use Google Play billing, and use the network and see whether there is one. Only Google Play billing needs the network. The game does not ask for your location, contacts, camera, microphone or files.',
  },
  {
    title: 'Deleting your data',
    text: 'Settings, "Erase my progress" deletes progress and statistics. Your settings and the purchase codes stay. Uninstalling the game, or clearing its storage in the Android settings, deletes everything on the device.',
  },
  {
    title: 'What Google Play shows the developer',
    text: 'Like every app on Google Play, Millis gets general figures from Google, such as how many people installed it, orders, and crash reports from phones whose owners agreed to share them. Google collects these under its own privacy policy. The game adds nothing to them.',
  },
  {
    title: 'Children',
    text: 'The game collects no data from anyone, children included.',
  },
  {
    title: 'Changes and contact',
    text: 'If this policy changes, the new version appears here with a new date. Questions? Write to the developer, Himkush1414, at the contact address on the game\'s Google Play page.',
  },
];
