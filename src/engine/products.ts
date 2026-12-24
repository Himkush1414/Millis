/**
 * What the shop sells. The ids must match the one-time products in Play Console exactly (docs/BILLING.md).
 * Real prices always come from Google. The labels here are only shown if Google sends no name.
 */
export interface KeyPack {
  id: string;
  keys: number;
  label: string;
  badge?: string;
}

export const KEY_PACKS: readonly KeyPack[] = [
  { id: 'keys_1', keys: 1, label: 'Single Key' },
  { id: 'keys_5', keys: 5, label: 'Key Ring' },
  { id: 'keys_12', keys: 12, label: 'Key Vault', badge: 'Best value' },
];

export const PACKAGE_NAME = 'com.himkush1414.millis';

/**
 * The app's licence key from Play Console (Monetise, Monetisation setup, Licensing). It is a public key, not a secret:
 * it can check that Google signed a purchase, not make one. While it is empty, a store build sells nothing.
 */
export const PLAY_LICENSE_KEY = '';
