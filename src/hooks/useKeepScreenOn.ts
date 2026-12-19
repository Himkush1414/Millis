/**
 * Keeps the screen on while mounted. Like expo-keep-awake's useKeepAwake, but failures
 * never surface: on web the wake lock can be missing or denied, and leaving the screen
 * before it activated made the library's cleanup throw.
 */
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { useEffect, useId } from 'react';

export function useKeepScreenOn(): void {
  const tag = `millis${useId()}`;
  useEffect(() => {
    let active = false;
    let left = false;
    activateKeepAwakeAsync(tag)
      .then(() => {
        active = true;
        if (left) void deactivateKeepAwake(tag).catch(() => undefined);
      })
      .catch(() => undefined);
    return () => {
      left = true;
      if (active) void deactivateKeepAwake(tag).catch(() => undefined);
    };
  }, [tag]);
}
