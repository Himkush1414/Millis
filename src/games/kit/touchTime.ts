/**
 * When did a native touch really happen?
 *
 * The JS handler can run a frame or more after the finger landed if the JS thread is busy,
 * and judging by handler time would make the player look slower than they were. React
 * Native touches carry `nativeEvent.timestamp`, but its clock is not documented to match
 * `performance.now()` on every platform and version. So it is used only when it looks like
 * the same clock: slightly in the past, by at most MAX_LAG_MS. Otherwise handler time wins,
 * which is never earlier than the truth (no unfair bonus) and only a little late.
 */
export const MAX_LAG_MS = 150;

export function touchTime(eventTimestamp: unknown, handledAt: number): number {
  if (typeof eventTimestamp !== 'number' || !Number.isFinite(eventTimestamp)) return handledAt;
  const lag = handledAt - eventTimestamp;
  return lag >= 0 && lag <= MAX_LAG_MS ? eventTimestamp : handledAt;
}
