"use client";

import { SourceLink } from "@/app/source-link";
import {useState} from "react";
import {ArrowUpRight} from "lucide-react";
import {paginate} from "../../pagination";
import snapshot from "./gdp.json";
import styles from "./markets.module.css";

const dollars = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",notation:"compact",maximumFractionDigits:2});
const precise = new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
type Year = keyof typeof snapshot.economies[number]["usd"];

function Pages({current,pages,go}:{current:number;pages:number;go:(n:number)=>void}) {
  if (pages<2) return null;
  function move(n:number) {
    go(n);
    document.getElementById("results")?.focus();
  }
  return <nav aria-label="Pagination" className={styles.pages}>
    <button disabled={current===1} onClick={()=>move(current-1)}>Previous</button>
    <span>Page {current} of {pages}</span>
    <button disabled={current===pages} onClick={()=>move(current+1)}>Next</button>
  </nav>;
}

export function Economies() {
  const [year,setYear] = useState<Year>("2025");
  const [sort,setSort] = useState("largest");
  const [term,setTerm] = useState("");
  const [page,go] = useState(1);
  const ranked = [...snapshot.economies].sort((a,b)=>b.usd[year]-a.usd[year]);
  const rows = ranked.map((r,i)=>({...r,rank:i+1})).filter(r=>
    (r.name+" "+r.code).toLowerCase().includes(term.trim().toLowerCase()));
  if (sort==="name") rows.sort((a,b)=>a.name.localeCompare(b.name,"en"));
  if (sort==="smallest") rows.reverse();
  const {entries,current,pages} = paginate(rows,String(page),8);
  return <>
    <section className={`trade-scallops ${styles.metric}`}>
      <small>World Bank · Annual GDP in current US dollars</small>
      <h2>GDP by economy</h2>
      <p>Compare 40 selected economies. Ranks refer to this selection. Exchange rates and inflation affect these nominal values.</p>
      <div className={styles.controls}>
        <label>Economy<input type="search" placeholder="Name or code" value={term} onChange={e=>{setTerm(e.target.value);go(1);}}/></label>
        <label>Year<select value={year} onChange={e=>{setYear(e.target.value as Year);go(1);}}>
          <option>2025</option><option>2024</option><option>2023</option>
        </select></label>
        <label>Sort by<select value={sort} onChange={e=>{setSort(e.target.value);go(1);}}>
          <option value="largest">Highest GDP</option><option value="smallest">Lowest GDP</option><option value="name">Name A–Z</option>
        </select></label>
      </div>
    </section>
    <section className={`trade-scallops ${styles.metric}`}>
      <h2 id="results" tabIndex={-1} role="status">{year} · {rows.length} {rows.length===1?"economy":"economies"}</h2>
      {!rows.length && <p>No match. Try a country name or three-letter code.</p>}
      {entries.map(r=><details key={r.code} className={styles.row}>
        <summary><span>{r.rank}</span><span>{r.name}</span><strong>{dollars.format(r.usd[year])}</strong>
          <span aria-hidden="true" className={styles.bar}><span style={{width:100*r.usd[year]/ranked[0].usd[year]+"%"}}/></span>
        </summary>
        <dl>{(["2025","2024","2023"] as const).map(y=><div key={y}><dt>{y}</dt><dd>{precise.format(r.usd[y])}</dd></div>)}</dl>
        <SourceLink href={"https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations="+r.iso2}>World Bank series ↗</SourceLink>
      </details>)}
      <Pages current={current} pages={pages} go={go}/>
      <small>World Development Indicators · Source updated {snapshot.updated}. Values rounded for display. Bars are relative to the largest economy in the selected year.</small>
      <SourceLink href={snapshot.source}>Source data ↗</SourceLink> · <SourceLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</SourceLink>
    </section>
  </>;
}

const exchanges = [["New York Stock Exchange","New York","USD","www.nyse.com"],
  ["Nasdaq","New York","USD","www.nasdaq.com"],
  ["Toronto Stock Exchange","Toronto","CAD","www.tsx.com"],
  ["B3","São Paulo","BRL","www.b3.com.br/en_us/"],
  ["London Stock Exchange","London","GBP","www.londonstockexchange.com"],
  ["Frankfurt Stock Exchange","Frankfurt","EUR","www.boerse-frankfurt.de/en"],
  ["Euronext Paris","Paris","EUR","live.euronext.com/en/markets/paris"],
  ["SIX Swiss Exchange","Zurich","CHF","www.six-group.com/en/products-services/the-swiss-stock-exchange.html"],
  ["Tokyo Stock Exchange","Tokyo","JPY","www.jpx.co.jp/english/"],
  ["Shanghai Stock Exchange","Shanghai","CNY","english.sse.com.cn"],
  ["Hong Kong Exchanges and Clearing","Hong Kong","HKD","www.hkex.com.hk"],
  ["National Stock Exchange of India","Mumbai","INR","www.nseindia.com"],
  ["Taiwan Stock Exchange","Taipei","TWD","www.twse.com.tw/en/"],
  ["Singapore Exchange","Singapore","SGD","www.sgx.com"],
  ["Philippine Stock Exchange","Manila","PHP","www.pse.com.ph"],
  ["Australian Securities Exchange","Sydney","AUD","www.asx.com.au"]];

export function Exchanges() {
  const [term,setTerm] = useState("");
  const [page,go] = useState(1);
  const matches = exchanges.filter(([name,city,currency])=>[name,city,currency].join(" ").toLowerCase().includes(term.trim().toLowerCase()));
  const {entries,current,pages} = paginate(matches,String(page),8);
  return <section className="feed-card">
    <h2>Stock exchange directory</h2>
    <p>Selected trading venues and local currencies. Visit each exchange for current listings, trading hours and holidays.</p>
    <div className={styles.controls}><label>Find an exchange<input type="search" value={term}
      placeholder="Exchange, city or currency" onChange={e=>{setTerm(e.target.value);go(1);}}/></label></div>
    <small id="results" role="status" tabIndex={-1}>{matches.length} of {exchanges.length} exchanges</small>
    {entries.map(([name,city,currency,url])=><SourceLink key={name} className={styles.venue} href={"https://"+url}>
      <span>{name}<small>{city} · {currency}</small></span><ArrowUpRight aria-hidden="true" size={18}/>
    </SourceLink>)}
    <Pages current={current} pages={pages} go={go}/>
  </section>;
}

const basket = [
  ["EUR/USD",-0.576,"1.10"],["USD/JPY",0.136,"150"],["GBP/USD",-0.119,"1.28"],
  ["USD/CAD",0.091,"1.36"],["USD/SEK",0.042,"10.50"],["USD/CHF",0.036,"0.90"],
] as const;
const examples = basket.map(([, ,rate])=>String(rate));

export function DollarIndex() {
  const [rates,setRates] = useState(examples);
  const valid = rates.every(r=>Number.isFinite(Number(r)) && Number(r)>0);
  const index = basket.reduce((total,[,power],i)=>total * Math.pow(Number(rates[i]),power),50.14348112);
  return <>
    <section className={`trade-scallops ${styles.metric}`}>
      <small>ICE US Dollar Index · DXY</small>
      <h2>USD index calculator</h2>
      <p>Illustrative exchange rates only. No live index or futures quote is connected.</p>
      <output className={styles.index} aria-label="Calculated index">{valid && Number.isFinite(index) && index>0 ? index.toFixed(3)+" points" : "Enter six positive rates"}</output>
      <div className={styles.controls}>{basket.map(([pair,power],i)=><label key={pair}>{pair} · {(Math.abs(power)*100).toFixed(1)}%
        <input type="number" inputMode="decimal" step="any" min="0" aria-invalid={!(Number(rates[i])>0)}
          value={rates[i]} onChange={e=>setRates(rates.map((r,j)=>j===i ? e.target.value : r))}/>
      </label>)}</div>
      <button className={styles.reset} onClick={()=>setRates(examples)}>Reset example rates</button>
    </section>
    <section className="feed-card">
      <h2>How the basket works</h2>
      <p>The calculation multiplies 50.14348112 by each rate raised to its signed weight. EUR/USD and GBP/USD use negative powers because the dollar is quoted second.</p>
      <SourceLink href="https://www.ice.com/publicdocs/futures_us/ICE_Dollar_Index_FAQ.pdf">ICE formula and weights ↗</SourceLink>
      <p>ICE futures are separate contracts. The Federal Reserve publishes a different trade-weighted dollar series.</p>
      <SourceLink href="https://www.ice.com/products/194/US-Dollar-Index-Futures">ICE dollar futures ↗</SourceLink> · <SourceLink href="https://www.federalreserve.gov/releases/h10/summary/">Federal Reserve indexes ↗</SourceLink>
    </section>
  </>;
}
