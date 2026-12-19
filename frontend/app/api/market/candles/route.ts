import { NextRequest, NextResponse } from "next/server";
import { intervals, parseBars } from "@/lib/chart-data";
import { allCryptoPairs } from "@/lib/spot-prices";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const pair = allCryptoPairs.find(item => item.symbol === params.get("symbol"));
  const interval = intervals.find(item => item === params.get("interval"));
  if (!pair || !interval) return NextResponse.json({error:"Unsupported pair or interval"}, {status:400});
  const url = new URL("https://api.binance.us/api/v3/klines");
  url.search = new URLSearchParams({ symbol: pair.symbol, interval, limit:"240" }).toString();
  try {
    const response = await fetch(url, {signal: AbortSignal.timeout(8000), next:{revalidate:30}});
    const bars = response.ok ? parseBars(await response.json()) : [];
    if (!bars.length) throw new Error("Empty series");
    const capturedAt = Date.parse(response.headers.get("date") ?? "") || Date.now();
    return NextResponse.json({symbol:pair.symbol, interval, bars, capturedAt});
  } catch {
    return NextResponse.json({error:"History unavailable"}, {status:503});
  }
}
