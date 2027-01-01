export const eurDefaultMinutes = 144 * 60;

const newYork = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York", weekday: "short", hour: "2-digit", minute: "2-digit",
  hourCycle: "h23",
});

// Regular XAU/USD session proxy, not a provider status or holiday calendar.
// The close is always on a weekday. Read its own offset across DST weekends.
function goldClose(now: number) {
  const parts = Object.fromEntries(newYork.formatToParts(now).map(p => [p.type, p.value]));
  const minute = Number(parts.hour) * 60 + Number(parts.minute);
  const day = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
  const close = 16 * 60 + 59;
  const reopen = 18 * 60 + 5;
  if (day !== 6 && ((day !== 0 && minute < close) || (day !== 5 && minute >= reopen))) return null;
  const daysBack = day === 0 ? 2 : day === 6 ? 1 : 0;
  const estimate = Math.floor(now / 60000) * 60000 - (daysBack * 1440 + minute - close) * 60000;
  const atClose = Object.fromEntries(newYork.formatToParts(estimate).map(p => [p.type, p.value]));
  return estimate + (close - Number(atClose.hour) * 60 - Number(atClose.minute)) * 60000;
}

export function quoteAgeMessage(symbol: string, observed: string, now: number, minutes: number) {
  const at = Date.parse(observed);
  if (!Number.isFinite(at) || at > now + 300000) return "Quote age unknown";
  const closedAt = symbol === "XAUUSD" ? goldClose(now) : null;
  const stale = (closedAt ?? now) - at >= minutes * 60000;
  if (closedAt !== null) {
    return stale ? "Stale quote at close · outside usual gold hours" : "Outside usual gold hours · last quote";
  }
  const limit = minutes % 60 ? `${minutes} min` : `${minutes / 60} h`;
  return stale ? `Stale quote · at least ${limit} old` : null;
}
