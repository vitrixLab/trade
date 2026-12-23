import { chartPairs } from "./chart-data";

export const collectionSymbols = chartPairs.map(pair => pair.symbol);
export type CollectionSymbol = typeof collectionSymbols[number];

export function sourcePath(symbol: string) {
  return "/market/source/" + encodeURIComponent(symbol.toLowerCase());
}

export type Series = {
  symbol: CollectionSymbol;
  minuteBaseline?: string;
  unit: string;
  provider: string;
  kind: string;
  url: string;
  observation: {
    value: string; observedAt: string; provider?: string; retrievedAt?: string; url: string;
  } | null;
  lastAttempt: { status: string; retrievedAt: string } | null;
};

export function displayTime(value: string) {
  return value.replace("T", " ").replace(/(?:\.\d+)?Z$/, " UTC");
}

// Only publish fields used by the feed. Never follow a URL from a snapshot.
export function publicSnapshot(raw: unknown) {
  if (!raw || typeof raw !== "object" || !("currency" in raw) || raw.currency !== "USD" ||
      !("series" in raw) || !Array.isArray(raw.series)) throw new Error("Invalid collection");
  const series = raw.series.map((row: Series) => {
    const { symbol, unit, provider, kind, observation, lastAttempt } = row;
    if (!collectionSymbols.includes(symbol) || ![unit, provider, kind].every(v => typeof v === "string") ||
        (observation && (typeof observation.value !== "string" || !Number.isFinite(Number(observation.value)) ||
          Number(observation.value) <= 0 || typeof observation.observedAt !== "string")) ||
        (lastAttempt && (typeof lastAttempt.status !== "string" || typeof lastAttempt.retrievedAt !== "string"))) {
      throw new Error("Invalid market series");
    }
    const url = sourcePath(symbol);
    return {
      symbol, unit, provider, kind, url,
      minuteBaseline: typeof row.minuteBaseline === "string" && Number.isFinite(Number(row.minuteBaseline))
        && Number(row.minuteBaseline) > 0 ? row.minuteBaseline : undefined,
      observation: observation ? {
        value: observation.value, observedAt: observation.observedAt, url,
        provider: typeof observation.provider === "string" ? observation.provider : provider,
        retrievedAt: typeof observation.retrievedAt === "string" ? observation.retrievedAt : undefined,
      } : null,
      lastAttempt: lastAttempt ? {status:lastAttempt.status, retrievedAt:lastAttempt.retrievedAt} : null,
    };
  });
  return {currency: "USD", series};
}
