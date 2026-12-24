import {ChartReveal} from "@/app/chart-loading";
import {Views} from "./charts";
import s from "./charts.module.css";

export const basket = [
  ["EUR/USD",-0.576,"1.10"],["USD/JPY",0.136,"150"],["GBP/USD",-0.119,"1.28"],
  ["USD/CAD",0.091,"1.36"],["USD/SEK",0.042,"10.50"],["USD/CHF",0.036,"0.90"],
] as const;
export const examples = basket.map(([, ,rate])=>String(rate));
export const calculate=(rates:string[])=>basket.reduce((total,[,power],i)=>total * Number(rates[i])**power,50.14348112);
const colors=["#165947","#315fa0","#a95228","#735490","#107580","#994060"];
const signed=(n:number)=>(n>0?"+":"")+n.toFixed(4);

export function BasketChart({rates}:{rates:string[]}) {
  const end=calculate(rates);
  const levels=Array.from({length:7},(_,n)=>calculate([...rates.slice(0,n),...examples.slice(n)]));
  return <Views name="USD index scenario" param="basket" modes={["Weights","Sensitivity","Waterfall","Table"]}>{mode=>{
    const weights=mode==="Weights", waterfall=mode==="Waterfall";
    const rows=basket.map(([pair,power],i)=>({
      pair,weight:Math.abs(power)*100,
      sensitivity:end*(1.01**power-1),
      change:levels[i+1]-levels[i]
    }));
    const extent=waterfall?levels.map(n=>n-levels[0]):rows.map(r=>r.sensitivity);
    if(!extent.every(Number.isFinite)) return <p>Use smaller rate changes to compare scenarios.</p>;
    const low=Math.min(0,...extent),high=Math.max(0,...extent);
    const y=(n:number)=>205-165*(n-low)/(high-low||1);
    return <figure className={s.figure}>
      <figcaption>{weights?"Currency basket":waterfall?"Change from example rates":mode==="Table"?"Scenario data":"One rate up 1%"} · Simulation</figcaption>
      <small>{weights?"Absolute basket weights":waterfall?"Each edited rate replaces its example in the order shown. Contributions depend on order.":"Sensitivity holds the other five rates fixed. Changes are in index points."}</small>
      {mode!=="Table" && <ChartReveal key={mode}>{weights?<svg viewBox="0 0 220 220" className={s.donut} aria-hidden="true">
        {rows.map((r,i)=><circle key={r.pair} cx="110" cy="110" r="87" fill="none" stroke={colors[i]} strokeWidth="32" pathLength="100"
          strokeDasharray={r.weight+" "+(100-r.weight)} strokeDashoffset={-rows.slice(0,i).reduce((n,a)=>n+a.weight,0)} transform="rotate(-90 110 110)"/>)}
        <text x="110" y="111" textAnchor="middle" fontWeight="bold" fontSize="26">100%</text><text x="110" y="132" textAnchor="middle">6 currencies</text>
      </svg>:<div className={s.canvas} role="region" aria-label="Simulated point changes" tabIndex={0}>
        <svg viewBox="0 0 540 244" style={{minWidth:490}} aria-hidden="true">
          <line x1="0" y1={y(0)} x2="540" y2={y(0)} stroke="#809388"/>
          {rows.map((r,i)=>{
            const a=waterfall?levels[i]-levels[0]:0,b=waterfall?extent[i+1]:r.sensitivity;
            const x=45+i*90;
            return <g key={r.pair}>
              <rect x={x-24} y={Math.min(y(a),y(b))} width="48" height={Math.max(1,Math.abs(y(a)-y(b)))} fill={b<a?"#a33442":"#12634d"}/>
              {waterfall && i<5 && <line x1={x+24} x2={x+66} y1={y(b)} y2={y(b)} stroke="#65726d" strokeDasharray="3 2"/>}
              <text x={x} y={Math.min(y(a),y(b))-8} textAnchor="middle">{signed(b-a)}</text>
              <text x={x} y="231" textAnchor="middle">{r.pair}</text>
            </g>;
          })}
        </svg>
      </div>}</ChartReveal>}
      {waterfall && <p>{levels[0].toFixed(3)} to {end.toFixed(3)} · {signed(end-levels[0])} points</p>}
      <div className={s.data} role="region" tabIndex={0} aria-label="Dollar basket values"><table>
        <caption className="sr-only">Simulated basket by pair. Changes in points.</caption>
        <thead><tr><th scope="col">Pair</th><th scope="col">Weight</th><th scope="col">+1% impact</th><th scope="col">Contribution</th></tr></thead>
        <tbody>{rows.map((r,i)=><tr key={r.pair}><th scope="row"><i style={{background:colors[i]}}/>{r.pair}</th>
          <td>{r.weight.toFixed(1)}%</td><td>{signed(r.sensitivity)}</td><td>{signed(r.change)}</td></tr>)}</tbody>
      </table></div>
    </figure>;
  }}</Views>;
}
