"use client";

import motion from "@/app/chart-loading.module.css";
import { JumpLink } from "@/app/skip-link";
import { SlidersHorizontal, Landmark } from "lucide-react";

import {useState} from "react";
import {asOf,bp,difference,level,rate,type Observation} from "./model";
import styles from "./research.module.css";

const fields = {country:"Country",region:"Region",institution:"Institution",asset:"Asset class",frequency:"Frequency"};
type Field = keyof typeof fields;
type Series = Record<Field | "id",string>;
const keys = Object.keys(fields) as Field[];
const end = "2025-04-30";

const day = new Intl.DateTimeFormat("en-GB", {day:"numeric", month:"short", year:"numeric", timeZone:"UTC"});
function HistoryMove({value}:{value:number|null}) {
  const direction = value === null || value === 0 ? "flat" : value > 0 ? "up" : "down";
  return <span className={styles.move} data-direction={direction}>
    <span aria-hidden="true">{direction==="up" ? "▲ " : direction==="down" ? "▼ " : ""}</span>{bp(value)}
  </span>;
}

function RateTrend({ values }: { values: Observation[] }) {
  const points = [...values].reverse();
  const levels = points.flatMap(row => row.low === null ? [] : [row.low]);
  if (levels.length < 2) return null;
  const min = Math.min(...levels);
  const range = Math.max(...levels) - min;
  const x = (i: number) => 6 + i * 168 / (points.length - 1);
  const y = (v: number) => range ? 54 - (v - min) * 46 / range : 31;
  return <svg className={motion.draw} viewBox="0 0 180 62" role="img"
    aria-label={"Lower bound or single rate: " + points.map(v => v.period + " " + rate(v.low)).join(", ")}>
    {points.map(({low,id},i) => {
      if (low === null) return null;
      const previous = points[i-1]?.low;
      return <g key={id}>
        {previous != null && <line x1={x(i-1)} y1={y(previous)} x2={x(i)} y2={y(low)} stroke="currentColor" strokeWidth="2.5"/>}
        <circle cx={x(i)} cy={y(low)} r="4" fill="currentColor"><title>{points[i].period} · {rate(low)}</title></circle>
      </g>;
    })}
  </svg>;
}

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
        <div className={styles.trend} data-direction={Math.sign(difference(r.latest.low,r.previous?.low) ?? 0)}>
          <div><strong>{level(r.latest)}</strong>
            <p>{bp(difference(r.latest.low,r.previous?.low))} since previous {r.frequency==="Meeting"?"meeting":"month"}</p>
            <small>{r.latest.period} · {r.latest.revision>1 ? "Revised" : "Original"}</small>
          </div>
          <RateTrend values={r.values}/>
        </div>
        <div className={styles.actions}><label><input type="checkbox" checked={compare.includes(r.id)}
          onChange={e=>setCompare(e.target.checked ? [...compare,r.id] : compare.filter(id=>id!==r.id))}/>
          Compare<span className="sr-only"> {r.institution}</span></label><JumpLink target="history">View history</JumpLink></div>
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
      <div className={styles.line}>
        <h2 id="history" tabIndex={-1}>Observation history</h2>
        <small>Simulated · As of {day.format(new Date(date || end))}</small>
      </div>
      <small>Change from the previous period in basis points (bp). When changes differ, the lower bound comes first.</small>
      <div className={styles.history} role="region" aria-label="Simulated observation history">
        {rows.filter(r=>r.latest).map(r=><table key={r.id}>
          <caption><Landmark size={17} aria-hidden="true"/>{r.institution}</caption>
          <thead><tr><th scope="col">Effective</th><th scope="col">Level</th><th scope="col">Move</th></tr></thead>
          <tbody>{r.values.map((v,i)=>{
            const prev = r.values[i+1];
            const lowMove = difference(v.low,prev?.low);
            const highMove = difference(v.high,prev?.high);
            return <tr key={v.id}>
              <th scope="row">
                <time dateTime={v.period}>{day.format(new Date(v.period))}</time>
                <small>Published <time dateTime={v.published}>{day.format(new Date(v.published))}</time></small>
                <small className={v.revision>1 ? styles.revised : undefined}>{v.revision>1?"Revised":"Original"} · v{v.revision}</small>
              </th>
              <td>{level(v)}</td>
              <td><HistoryMove value={lowMove}/>
                {v.high!==v.low && highMove!==lowMove && <HistoryMove value={highMove}/>}</td>
            </tr>;
          })}</tbody>
        </table>)}
      </div>
      <small>Source · Trade Analysis synthetic fixture v1. Sample coverage ends 30 April 2025. No forecast or live provider data.</small>
    </section>}
  </>;
}
