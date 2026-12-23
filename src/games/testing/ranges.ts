/**
 * The two long suites (human-speed players, random play) are cut into four files each, so
 * scripts/check.sh can run them side by side. A test checks that no level falls between two.
 */
export const LEVEL_RANGES = [[1, 13], [14, 26], [27, 38], [39, 50]] as const;
