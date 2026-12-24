"use client";

import {useRef,useState,type ReactNode} from "react";
import {useSearchParams} from "next/navigation";
import {ChartBar,ChartColumn,ChartLine,ChartPie,ChartScatter,LayoutDashboard,Maximize2,Table2,X} from "lucide-react";
import s from "./charts.module.css";

export function setQuery(values:Record<string,string>,replace=false) {
  const url=new URL(location.href);
  for (const [key,value] of Object.entries(values)) {
    if (value) url.searchParams.set(key,value);
    else url.searchParams.delete(key);
  }
  if (url.href===location.href) return;
  if (replace) history.replaceState(null,"",url);
  else history.pushState(null,"",url);
}

const icons={Bars:ChartBar,Columns:ChartColumn,Trends:ChartLine,Treemap:LayoutDashboard,Table:Table2,
  Bubbles:ChartScatter,Weights:ChartPie,Sensitivity:ChartColumn,Waterfall:ChartColumn};
type Mode=keyof typeof icons;
export function Views({name,param,modes,children}:{name:string;param:string;modes:Mode[];children:(mode:Mode)=>ReactNode}) {
  const [open,setOpen]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const value=useSearchParams().get(param);
  const mode=modes.find(m=>m.toLowerCase()===value) ?? modes[0];
  const controls=<div role="group" aria-label={name+" view"} className={s.toolbar}>
    {modes.map(m=>{
      const Icon=icons[m];
      return <button type="button" key={m} aria-pressed={mode===m}
        onClick={()=>setQuery({[param]:m===modes[0]?"":m.toLowerCase()})}>
        <Icon size={16} aria-hidden/>{m}
      </button>;
    })}
  </div>;
  const content=children(mode);
  return <div className={s.views}>
    <div className={s.head}>{controls}
      <button type="button" aria-label={"Expand "+name} title="Expand chart" onClick={()=>{setOpen(true);dialog.current?.showModal();}}><Maximize2 size={17} aria-hidden/></button>
    </div>
    <span role="status" className="sr-only">{name} · {mode}</span>
    {content}
    <dialog onClose={()=>setOpen(false)} ref={dialog} aria-label={name} className={s.dialog}>
      <div className={s.head}><strong>{name}</strong><button type="button" onClick={()=>dialog.current?.close()}><X size={17} aria-hidden/>Close</button></div>
      {open && <>{controls}{content}</>}
    </dialog>
  </div>;
}

export type Row={name:string;code:string;values:(number|null)[]};
const money=new Intl.NumberFormat("en-US",{style:"currency",currency:"USD",maximumFractionDigits:2});
const compact=new Intl.NumberFormat("en-US",{notation:"compact",maximumFractionDigits:1});
const palette=["#17584a","#315fa0","#a95228","#735490","#107580","#994060","#546325","#42546e"];
const paint=(i:number)=>palette[i%palette.length];
const sum=(rows:Row[])=>rows.reduce((n,r)=>n+(r.values[0]??0),0);

// Split along the longer dimension, keeping each rectangle proportional to its value.
function tiles(rows:Row[],x=0,y=0,w=560,h=276,offset=0):ReactNode {
  if(!rows.length) return null;
  if(rows.length===1) {
    const r=rows[0];
    return <g key={r.code}><title>{r.name+" "+money.format(r.values[0]!)}</title>
      <rect x={x} y={y} width={w} height={h} fill={paint(offset)} stroke="white" strokeWidth={2}/>
      {w>52 && h>26 && <text x={x+w/2} y={y+h/2+5} textAnchor="middle" fill="white" fontWeight="bold">{r.code}</text>}
    </g>;
  }
  const total=sum(rows);
  let n=1;
  while(n<rows.length-1 && sum(rows.slice(0,n))<total/2) n++;
  const a=rows.slice(0,n),b=rows.slice(n),ratio=sum(a)/total;
  return w>=h ? <>{tiles(a,x,y,w*ratio,h,offset)}{tiles(b,x+w*ratio,y,w*(1-ratio),h,offset+n)}</>
    : <>{tiles(a,x,y,w,h*ratio,offset)}{tiles(b,x,y+h*ratio,w,h*(1-ratio),offset+n)}</>;
}

export function Plot({rows,mode,labels,title}:{rows:Row[];mode:Mode;labels:string[];title:string}) {
  const valid=rows.filter(r=>r.values.every(v=>v!==null));
  const tree=mode==="Treemap",bubble=mode==="Bubbles",trend=mode==="Trends";
  const shown=tree?valid.filter(r=>r.values[0]!>0):bubble?valid:rows;
  const max=Math.max(1,...shown.flatMap(r=>bubble?[r.values[1]!]:r.values.map(n=>n??0)));
  const maxX=Math.max(1,...shown.map(r=>r.values[0]??0));
  const top=(n:number)=>242-210*n/max;
  const width=mode==="Columns"?Math.max(560,rows.length*40+70):560;
  const step=(width-70)/Math.max(1,shown.length);
  const format=(v:number|null)=>v===null?"N/A":money.format(v);
  return <figure className={s.figure}>
    <figcaption>{title} · USD</figcaption>
    {mode!=="Table" && <>
      <small>{tree?"Area shows share of displayed total · "+money.format(sum(shown)):
        bubble?"Market cap across · Annual trading value up · Equal marker sizes":
        trend?"Annual nominal GDP · 2023 to 2025":labels.join(" / ")+" · Zero baseline"}</small>
      {shown.length>0 && <div className={s.canvas} tabIndex={0} role="region" aria-label={title+" chart, values in table below"}>
        <svg aria-hidden="true" viewBox={`0 0 ${width} 288`} style={{minWidth:width===560?420:width}}>
          {tree?tiles(shown):<>
            {[0,1,2,3,4].map(i=><g key={i}>
              <line x1="64" x2={width-6} y1={242-i*52.5} y2={242-i*52.5} stroke="#d4dfdc"/>
              <text x="57" y={247-i*52.5} textAnchor="end">{compact.format(max*i/4)}</text>
            </g>)}
            {trend && labels.map((l,i)=><text key={l} x={78+i*225} y={267} textAnchor="middle">{l}</text>)}
            {bubble && [0,1,2,3,4].map(i=><text key={i} x={74+i*114} y={268} textAnchor="middle">{compact.format(maxX*i/4)}</text>)}
            {shown.map(({name,code,values},i)=>{
              const x=64+(i+.5)*step;
              const points=values.map((v,j)=>[78+j*225,top(v??0)]);
              return <g key={code}><title>{name+" "+values.map(format).join(" / ")}</title>
                {trend?<><polyline points={points.map(p=>p.join(",")).join(" ")} fill="none" stroke={paint(i)} strokeWidth={3} strokeDasharray={["none","8 4","3 3","12 4 3 4","15 5"][i]}/>
                  {points.map(([cx,cy],j)=><circle key={j} cx={cx} cy={cy} r={5} fill={paint(i)} stroke="white"/>)}</>:
                  bubble?<circle cx={74+456*values[0]!/maxX} cy={top(values[1]!)} r="7" opacity=".8" fill={paint(i)} stroke="white"/>:
                  <>{values.map((v,j)=>v===null?null:<rect key={j} x={x-step*.35+j*step*.7/values.length} y={top(v)} width={step*.67/values.length} height={242-top(v)} rx={2} fill={paint(j)}/>)}
                    <text x={x} y={265} textAnchor="middle" fontSize={Math.min(14,step*.44)}>{code}</text></>}
              </g>;
            })}
          </>}
        </svg>
      </div>}
      {rows.some(r=>r.values.includes(null)) && <small>Missing observations are excluded from the chart and marked N/A below.</small>}
    </>}
    <div className={s.data} tabIndex={0} role="region" aria-label={title+" values"}>
      <table><caption className="sr-only">{title} in USD</caption><thead><tr><th scope="col">Economy</th>{labels.map((l,j)=><th key={l} scope="col">
        {mode==="Columns" && <i style={{background:paint(j)}}/>}{l}</th>)}</tr></thead>
        <tbody>{rows.map((r,i)=><tr key={r.code}><th scope="row">
          {(trend||tree||bubble) && <i style={{background:paint(Math.max(0,shown.indexOf(r)))}}/>}
          {r.code} · {r.name}</th>{r.values.map((v,j)=><td key={j}>{format(v)}</td>)}</tr>)}</tbody>
      </table>
    </div>
  </figure>;
}
