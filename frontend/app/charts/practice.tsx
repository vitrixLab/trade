"use client";

import {ArrowDownToLine,ArrowUpRight,Check,LogOut,RefreshCw,Ticket} from "lucide-react";
import {useRef,useState} from "react";
import {useCollection} from "../market-collection";
import {QuoteFreshness} from "../quote-freshness";
import {displayTime} from "@/lib/collection";
import s from "./paper.module.css";

import {fill,money,units} from "./practice-math";
type Fill = ReturnType<typeof fill>;
type Closed = {entry:Fill; exit:Fill; net:bigint};

export function Practice({symbol}:{symbol:string}) {
  const {series,loading,failed,refresh}=useCollection();
  const quote=series?.find(row=>row.symbol===symbol);
  const observation=quote?.observation;
  const attempt=quote?.lastAttempt?.status;
  const warning=failed?"Refresh failed":attempt==="empty"?"Latest retrieval was empty":
    attempt==="error"?"Latest retrieval failed":"";
  const reference=observation && units(observation.value)>0 ? observation.value : "";
  const priceInput=useRef<HTMLInputElement>(null);
  const result=useRef<HTMLParagraphElement>(null);
  const [entry,setEntry]=useState<Fill|null>(null);
  const [quantity,setQuantity]=useState("");
  const [price,setPrice]=useState("");
  const [journal,setJournal]=useState<Closed[]>([]);
  const [message,setMessage]=useState("");
  const unit=symbol==="XAUUSD"?"troy oz":symbol.slice(0,-3);
  const [usedSaved,setUsedSaved]=useState(false);
  const copied=usedSaved && Boolean(reference && price===reference);
  const current=fill(price,quantity);
  const valid=entry ? current.minimum : current.valid;
  const net=entry ? current.proceeds-entry.cost : BigInt(0);
  const positive=net>0;
  const outcome=net===BigInt(0)?"Break even":positive?"Profit":"Loss";
  function submit() {
    if(!valid) return;
    setUsedSaved(false);
    if(!entry) {
      setEntry(current);
      requestAnimationFrame(()=>priceInput.current?.focus());
      setPrice("");
      setMessage("Position open. Enter a price to simulate selling all units.");
    } else {
      setJournal(rows=>[{entry,exit:current,net},...rows]);
      setEntry(null);
      requestAnimationFrame(()=>result.current?.focus());
      setPrice("");
      setQuantity("");
      setMessage("Closed · "+outcome+" "+money(net)+" after fees");
    }
  }
  return <div className={s.practice}>
    {reference && quote && <QuoteFreshness row={quote}/>}
    <div className={"trade-scallops "+s.reference}>
      <div className={s.line}><strong>{symbol==="XAUUSD"?"Gold":unit} / USD</strong>
        <button className={s.refresh} type="button" onClick={()=>{if(!loading) refresh();}} aria-busy={loading} aria-disabled={loading}><RefreshCw size={15} aria-hidden="true"/>{loading?"Checking…":"Refresh"}</button>
      </div>
      {reference && observation ? <>
        <small aria-live="polite" className="empty:hidden">{warning}</small>
        <small>{attempt==="cached"?"Last closed minute":"Saved price"} · {observation.provider || quote?.provider}</small>
        <b>${reference}</b>
        <small>Observed <time dateTime={observation.observedAt}>{displayTime(observation.observedAt)}</time></small>
        <button className={s.copy} type="button" onClick={()=>{setUsedSaved(true);setPrice(reference);setMessage("");}} aria-live="polite" data-copied={copied}>
          {copied?<Check size={17} aria-hidden="true"/>:<ArrowDownToLine size={17} aria-hidden="true"/>}
          {copied?(entry?"Exit price applied":"Entry price applied"):"Use saved price"}
        </button>
      </> : <small>{loading?"Loading saved price…":"Saved price unavailable. Enter an example below."}</small>}
    </div>
    <small>Practice money only. Your prices determine the result. Reloading, leaving this page or changing pairs clears your position and history.</small>
    <form className={s.practice} onSubmit={e=>{e.preventDefault();submit();}}>
      {entry ? <div className={"trade-scallops "+s.amount}>
        <strong>Open position</strong>
        <p>{entry.quantity} {unit} × ${entry.price}</p>
        <p>Entry including fee {money(entry.cost)}</p>
      </div> : <label>Practice quantity ({unit})
        <input inputMode="decimal" placeholder="0.00" maxLength={18} required value={quantity}
          onChange={e=>setQuantity(e.target.value)}/>
      </label>}
      {!entry && symbol==="XAUUSD" && <div className={s.sizes} role="group" aria-label="Quick quantity in troy ounces">
        {["0.01","0.1","0.5","1"].map(q=><button key={q} type="button" aria-pressed={units(quantity)===units(q)}
          onClick={()=>setQuantity(q)}>{q} oz</button>)}
      </div>}
      <label>{entry?"Exit":"Entry"} price (USD)
        <input ref={priceInput} inputMode="decimal" placeholder="0.00" required maxLength={18} value={price}
          onChange={e=>{setUsedSaved(false);setPrice(e.target.value);}}/>
      </label>
      <small>$10,000 entry cap · 0.10% fee each way</small>
      {valid ? <div className={"trade-scallops "+s.amount}>
        <div className={s.line}><span>{entry?"Exit":"Entry"} fee</span><span>{money(current.fee)}</span></div>
        <div className={s.line}><span>{entry?"Net proceeds":"Total cost"}</span><b>{money(entry?current.proceeds:current.cost)}</b></div>
        {entry && <strong className={s.line}><span>{outcome} after fees</span><span>{money(net)}</span></strong>}
      </div> : price && quantity ? <small role="alert">Use positive numbers with up to 8 decimal places. Minimum value $0.01. {entry?"":"Include the fee in the entry cap."}</small> : null}
      <button type="submit" className={s.execute} data-exit={Boolean(entry)} disabled={!valid}>
        {entry?<LogOut aria-hidden="true" size={20}/>:<Ticket aria-hidden="true" size={21}/>}
        <span>{entry?"Close paper trade":"Open paper trade"}</span>
        <ArrowUpRight aria-hidden="true" size={20}/>
      </button>
    </form>
    <p ref={result} tabIndex={-1} role="status">{message}</p>
    {journal.length>0 && <section className={s.journal} aria-label="Practice history">
      <div className={s.line}><strong>Practice history</strong><b>{money(journal.reduce((total,r)=>total+r.net,BigInt(0)))}</b></div>
      {journal.map((row,i)=><details key={journal.length-i}>
        <summary>{row.entry.quantity} {unit} · {money(row.net)} net</summary>
        <p>Entry ${row.entry.price} → Exit ${row.exit.price}</p>
        <p>Before fees {money(row.exit.gross-row.entry.gross)}</p>
        <p>Fees {money(row.entry.fee+row.exit.fee)} (entry {money(row.entry.fee)}, exit {money(row.exit.fee)})</p>
        <p>After fees {money(row.net)}</p>
      </details>)}
    </section>}
  </div>;
}
