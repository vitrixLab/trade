import { allCryptoPairs } from "@/lib/spot-prices";

const symbols = allCryptoPairs.map(pair => pair.symbol);
const endpoint = new URL("https://api.binance.us/api/v3/ticker/24hr");
endpoint.searchParams.set("symbols", JSON.stringify(symbols));

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch(endpoint, {
      next: {revalidate:60}, redirect:"error", signal:AbortSignal.timeout(7000),
    });
    if (!response.ok) throw Error();
    const rows = await response.json();
    if (!Array.isArray(rows)) throw Error();
    const activity = rows.flatMap(row => {
      if (!row || !symbols.includes(row.symbol) ||
          typeof row.quoteVolume !== "string" || !/^\d+(\.\d+)?$/.test(row.quoteVolume) ||
          typeof row.priceChangePercent !== "string" || !/^-?\d+(\.\d+)?$/.test(row.priceChangePercent) ||
          !Number.isSafeInteger(row.closeTime) || Math.abs(Date.now()-row.closeTime)>300_000) return [];
      const volume = Number(row.quoteVolume);
      const change = Number(row.priceChangePercent);
      return Number.isFinite(volume) && Number.isFinite(change) ? [[row.symbol,{volume,change}]] : [];
    });
    if (!activity.length) throw Error();
    return Response.json(Object.fromEntries(activity), {headers:{"Cache-Control":"public, max-age=30"}});
  } catch {
    return Response.json({error:"Market activity unavailable"}, {status:503,headers:{"Cache-Control":"no-store"}});
  }
}
