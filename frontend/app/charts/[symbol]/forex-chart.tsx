import { JumpLink } from "@/app/skip-link";
import {ChartFrame} from "./chart-frame";
import { PaperCheck } from "./paper-check";
import styles from "./chart.module.css";

export function ForexChart({symbol,children}:{children?:React.ReactNode;symbol:"XAUUSD"|"EURUSD"}) {
  const config = {
    symbol:"OANDA:"+symbol, interval:"60", timezone:"Etc/UTC", theme:"light",
    style:"1", width:"100%", height:"100%", autosize:true, allow_symbol_change:false, hide_side_toolbar:false,
  };
  return <section className={styles.panel} aria-label={symbol+" chart"}>
    <h2 className="font-semibold">{symbol} · OANDA</h2>
    <PaperCheck symbol={symbol}>
      <p className={styles.note}>Check the source and time of the saved price. It may differ from the TradingView chart or spot quote.</p>
      <a className="inline-flex min-h-11 items-center" href={"/market/source/"+symbol.toLowerCase()}>Read saved price and source</a>
    </PaperCheck>
    <JumpLink className="inline-flex min-h-11 items-center text-sm" target="after-chart">Skip interactive chart</JumpLink>
    <ChartFrame key={symbol} title={symbol+" interactive candlestick chart"}
      src={"https://www.tradingview-widget.com/embed-widget/advanced-chart/?locale=en#"+encodeURIComponent(JSON.stringify(config))} />
    <p id="after-chart" tabIndex={-1} className={styles.note}>Chart provided by TradingView.</p>
    {children}
  </section>;
}
