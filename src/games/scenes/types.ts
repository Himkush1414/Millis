import type { ComponentType } from 'react';

export interface Scene {
  /** Sky gradient, top to bottom. Mid-dark and saturated, so white text and bright targets both read. */
  sky: readonly [string, string];
  /** The painting, in stage units. Keep tones close together in the middle, where play happens. */
  Art: ComponentType;
}
