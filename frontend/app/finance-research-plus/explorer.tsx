"use client";

import { SlidersHorizontal, Landmark } from "lucide-react";

import {useState} from "react";
import {asOf,bp,difference,level,rate,type Observation} from "./model";
import styles from "./research.module.css";

const fields = {country:"Country",region:"Region",institution:"Institution",asset:"Asset class",frequency:"Frequency"};
type Field = keyof typeof fields;
type Series = Record<Field | "id",string>;
const keys = Object.keys(fields) as Field[];
const end = "2025-04-30";

export function Explorer({catalog,observations}:{catalog:Series[];observations:Observation[]}) {
  const [filters,setFilters] = useState<Partial<Record<Field,string>>>({});
  const [date,setDate] = useState(end);
  const [compare,setCompare] = useState<string[]>(["us","uk"]);
  const visible = catalog.filter(s=>keys.every(k=>!filters[k] || filters[k]===s[k]));
  const history = asOf(observations,(date || end)+"T23:59:59Z");
  const rows = visible.map(s=>{
    const values = history.filter(v=>v.series===s.id);
    return {...s,values,latest:values[0],previous:values[1]};
  });
  const selected = rows.filter(row=>compare.includes(row.id) && row.latest);
  const csv = ["fixture_id,institution,period,low_bp,high_bp,revision,published_utc,received_utc",
    ...rows.flatMap(r=>r.values.map(v=>[v.id,r.institution,v.period,v.low,v.high,v.revision,v.published,v.received].join(",")))].join("\r\n");
  const hasData = rows.some(r=>r.latest);
  return <>
    <details className={styles.options}>
      <summary><SlidersHorizontal size={18} aria-hidden="true"/> Filters and date
        <span>{keys.filter(k=>filters[k]).length + Number(date !== end) || "All"}</span>
      </summary>
      <div className={styles.filters}>
      {keys.map(k=><label key={k}>{fields[k]}
        <select value={filters[k] ?? ""} onChange={e=>setFilters({...filters,[k]:e.target.value})}>
          <option value="">All</option>
          {[...new Set(catalog.map(s=>s[k]))].map(v=><option key={v}>{v}</option>)}
        </select>
      </label>)}
      <label>As of<input type="date" max={end} value={date} onChange={e=>setDate(e.target.value)}/></label>
      <button onClick={()=>{setFilters({});setDate(end);setCompare(["us","uk"]);}}>Reset</button>
    </div>
    </details>
    <div className={styles.line}>
      <h2 role="status">{hasData ? "Snapshot · "+(date || end) : "No observations match this selection"}</h2>
      {hasData && <a download="simulated-rates.csv" href={"data:text/csv;charset=utf-8,"+encodeURIComponent(csv)}>Download sample CSV ↓</a>}
    </div>
    <div className={styles.cards}>
      {rows.filter(r=>r.latest).map(r=><article key={r.id} className={`feed-card trade-scallops ${styles.summary}`}>
        <div className={styles.byline}>
          <span aria-hidden="true"><Landmark size={21}/></span>
          <div><h3>{r.institution}</h3><small>{r.country} · {r.asset}</small></div>
        </div>
        <strong>{level(r.latest)}</strong>
        <p>{bp(difference(r.latest.low,r.previous?.low))} since previous {r.frequency==="Meeting"?"meeting":"month"}</p>
        <small>{r.latest.period} · {r.latest.revision>1 ? "Revised" : "Original"}</small>
        <div className={styles.actions}><label><input type="checkbox" checked={compare.includes(r.id)}
          onChange={e=>setCompare(e.target.checked ? [...compare,r.id] : compare.filter(id=>id!==r.id))}/>
          Compare<span className="sr-only"> {r.institution}</span></label><a href="#history">View history</a></div>
      </article>)}
    </div>
    {hasData && <section className={`trade-scallops ${styles.panel} ${styles.comparison}`}>
      <h2>Compare levels</h2>
      <p>Bars show the lower bound for ranges and the quoted level for single rates. Scale from 0% to 6%.</p>
      {!selected.length && <p>Select Compare on a series to include it here.</p>}
      {selected.map(r=><div key={r.id} className={styles.bar}>
        <span>{r.institution}</span>
        <div aria-hidden="true"><div style={{width:(r.latest.low ?? 0)/6+"%"}}/></div>
        <strong>{rate(r.latest.low)}</strong>
      </div>)}
      {selected.length===2 && selected[0].asset===selected[1].asset &&
        <p>{selected[0].institution} minus {selected[1].institution} · {bp(difference(selected[0].latest.low,selected[1].latest.low))}</p>}
    </section>}
    {hasData && <section className={styles.panel}>
      <h2 id="history" tabIndex={-1}>Observation history</h2>
      <p>Changes use consecutive periods. A blank source value stays unknown. Select an earlier date to see the vintage available then.</p>
      <div className={styles.scroll} tabIndex={0} role="region" aria-label="Simulated observation history">
        <table>
          <caption>Simulated values · Moves in basis points (bp)</caption>
          <thead><tr><th>Institution</th><th>Effective</th><th>Level</th><th>Move</th><th>Published</th><th>Vintage</th></tr></thead>
          <tbody>{rows.flatMap(r=>r.values.map((v,i)=>{
            const prev = r.values[i+1];
            return <tr key={v.id}><th scope="row">{r.institution}</th><td>{v.period}</td><td>{level(v)}</td>
              <td>{bp(difference(v.low,prev?.low))}{v.high!==v.low && " / "+bp(difference(v.high,prev?.high))}</td>
              <td>{v.published.slice(0,10)}</td><td>{v.revision>1?"Revised":"Original"} · v{v.revision}</td></tr>;
          }))}</tbody>
        </table>
      </div>
      <small>Source · Trade Analysis synthetic fixture v1. Sample coverage ends 30 April 2025. No forecast or live provider data.</small>
    </section>}
  </>;
}
