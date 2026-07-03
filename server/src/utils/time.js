/**
 * Convert a short duration string ("15m", "7d", "30s", "2h") to milliseconds.
 * Used for cookie max-age and reset-token expiry derived from env config.
 */
export function parseDurationToMs(duration) {
  const match = /^(\d+)\s*(ms|s|m|h|d)$/.exec(String(duration).trim());
  if (!match) {
    throw new Error(`Invalid duration format: "${duration}"`);
  }
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    ms: 1,
    s: 1000,
    m: 60_000,
    h: 3_600_000,
    d: 86_400_000,
  };
  return value * multipliers[unit];
}
