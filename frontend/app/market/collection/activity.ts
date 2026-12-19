import { useEffect, useState } from "react";
import type { CollectionSymbol, Series } from "@/lib/collection";

export const names: Record<CollectionSymbol,string> = {
  BTCUSD:"Bitcoin", ETHUSD:"Ethereum", SOLUSD:"Solana", XRPUSD:"XRP", DOGEUSD:"Dogecoin",
  ADAUSD:"Cardano", BNBUSD:"BNB", BCHUSD:"Bitcoin Cash", LTCUSD:"Litecoin", LINKUSD:"Chainlink",
  AVAXUSD:"Avalanche", DOTUSD:"Polkadot", XLMUSD:"Stellar", HBARUSD:"Hedera", XAUUSD:"Gold", EURUSD:"Euro",
};

export type Activity = {volume:number; change:number};
type Tickers = Partial<Record<CollectionSymbol,Activity>>;
export function useActivity() {
  const [tickers,setTickers] = useState<Tickers>();
  const [revision,update] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function load() {
      try {
        const response = await fetch("/api/market/activity",{signal:controller.signal});
        if (!response.ok) throw Error();
        const data = await response.json();
        if (!controller.signal.aborted) setTickers(data);
      } catch {
        if (!controller.signal.aborted) setTickers({});
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(load,60_000);
      }
    }
    void load();
    return () => {controller.abort(); clearTimeout(timer);};
  },[revision]);
  return {tickers,retry:()=>update(n=>n+1)};
}

export const views = {all:"All",hot:"Hot",up:"Gainers",down:"Losers"} as const;
export const sorts = {
  newest:"Newest first",volume:"24h volume ↓",rise:"24h change ↓",fall:"24h change ↑",
  high:"Price ↓",low:"Price ↑",name:"Pair A–Z",
} as const;

export function rankPairs(rows:Series[],tickers:Tickers,view:string,sort:string,search:string) {
  const volume = (r:Series) => tickers[r.symbol]?.volume ?? 0;
  const hot = rows.filter(r=>volume(r)>0).sort((a,b)=>volume(b)-volume(a)).slice(0,5).map(r=>r.symbol);
  const term = search.toLowerCase().replace(/[\s/-]/g,"");
  const posts = rows.filter(row=>{
    const symbol = row.symbol;
    const change = tickers[symbol]?.change ?? 0;
    if (view === "hot" && !hot.includes(symbol)) return false;
    if (view === "up" && change <= 0 || view === "down" && change >= 0) return false;
    return symbol.toLowerCase().includes(term) || names[symbol]?.toLowerCase().replaceAll(" ","").includes(term);
  });

  function metric(row:Series) {
    switch (sort) {
      case "volume": return tickers[row.symbol]?.volume;
      case "rise": case "fall": return tickers[row.symbol]?.change;
      case "high": case "low": return row.observation ? Number(row.observation.value) : undefined;
      default: return row.observation ? Date.parse(row.observation.observedAt) : undefined;
    }
  }
  posts.sort((a,b)=>{
    if (sort === "name") return a.symbol.localeCompare(b.symbol);
    const left = metric(a), right = metric(b);
    if (left === undefined || right === undefined) return Number(left===undefined)-Number(right===undefined);
    return sort === "low" || sort === "fall" ? left-right : right-left;
  });
  return {posts,hot};
}
