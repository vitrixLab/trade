import { expect, test } from "@playwright/test";
import { completeCollection } from "../lib/collection-supplement";
import { publicSnapshot } from "../lib/collection";

test("partial collector restores 16 pairs and only compares adjacent closed minutes", async () => {
  const saved = publicSnapshot({currency:"USD",series:["EURUSD","XAUUSD","BTCUSD","ETHUSD"].map(symbol =>
    ({symbol, unit:"USD", provider:"fixture", kind:"fixture", observation:null, lastAttempt:null}))});
  const minute = Math.floor(Date.now()/60000)*60000;
  const bar = (n:number) => [minute+n*60000,0,0,0,String(10+n),0,minute+n*60000+59999];
  const original = global.fetch;
  try {
    global.fetch = async input => {
      const symbol = new URL(String(input)).searchParams.get("symbol");
      if (symbol === "SOLUSD") throw Error();
      return Response.json([bar(symbol === "ETHUSD" ? -3 : -2),bar(-1),bar(0)]);
    };
    const {series} = await completeCollection(saved);
    expect(new Set(series.map(row=>row.symbol)).size).toBe(16);
    expect(series.find(row=>row.symbol==="BTCUSD")).toMatchObject({minuteBaseline:"8",observation:{value:"9"}});
    expect(series.find(row=>row.symbol==="ETHUSD")?.minuteBaseline).toBeUndefined();
    expect(series.find(row=>row.symbol==="SOLUSD")?.observation).toBeNull();
  } finally { global.fetch = original; }
});
