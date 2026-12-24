"use client";

import {lazy,Suspense,useRef,useState,type ReactNode} from "react";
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
export type Mode=keyof typeof icons;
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

const ChartBody=lazy(()=>import("./plot"));

export function Activity({label}:{label:string}) {
  return <span className={s.activity}>
    <span aria-hidden="true"><i/><i/><i/><i/></span>{label}
  </span>;
}

export function Plot(props:{rows:Row[];mode:Mode;labels:string[];title:string}) {
  const table=props.mode==="Table";
  return <Suspense fallback={
    <div className={s.placeholder} role="status">
      <div aria-hidden="true" className={table?s.lines:s.bars}>
        {[45,70,58,93,72,36,65,82].map(h=><span key={h} style={table?undefined:{height:h+"%"}}/>)}
      </div>
      <Activity label={table?"Preparing table":"Preparing chart"}/>
    </div>
  }>
    <ChartBody {...props}/>
  </Suspense>;
}
