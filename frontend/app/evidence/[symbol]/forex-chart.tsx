import { JumpLink } from "@/app/skip-link";
import { SourceLink } from "@/app/source-link";
import { PaperCheck } from "./paper-check";
import styles from "./chart.module.css";

export function ForexChart({symbol}:{symbol:"XAUUSD"|"EURUSD"}) {
  const config = {
    symbol:"OANDA:"+symbol, interval:"60", timezone:"Etc/UTC", theme:"light",
    style:"1", width:"100%", height:"100%", autosize:true, allow_symbol_change:false, hide_side_toolbar:false,
  };
  const source = "https://www.tradingview.com/chart/?symbol=OANDA%3A"+symbol;
  return <section className={styles.panel} aria-label={symbol+" chart"}>
    <h2 className="font-semibold">{symbol} · OANDA</h2>
    <PaperCheck symbol={symbol}>
      <p className={styles.note}>Check the source and time of the saved price. It may differ from the TradingView chart or spot quote.</p>
      <a className="inline-flex min-h-11 items-center" href={"/market/source/"+symbol.toLowerCase()}>Read saved price and source</a>
    </PaperCheck>
    <p className={styles.note}>TradingView controls the interactive chart. The saved price is a separate observation, not a history of these bars.</p>
    <JumpLink className="inline-flex min-h-11 items-center text-sm" target="after-chart">Skip interactive chart</JumpLink>
    <iframe title={symbol+" interactive candlestick chart"} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer"
      src={"https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#"+encodeURIComponent(JSON.stringify(config))} />
    <SourceLink id="after-chart" className={styles.note} href={source}>View {symbol} chart on TradingView</SourceLink>
  </section>;
}
