/**
 * Metro resolves `require('./file.wav')` to a numeric asset id.
 * React Native 0.88's strict TypeScript API does not declare `require`, so we do.
 */
declare function require(path: string): number;
