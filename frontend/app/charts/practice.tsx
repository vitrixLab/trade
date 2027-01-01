"use client";

import {ArrowDownToLine,ArrowUpRight,Check,LogOut,RefreshCw,Ticket} from "lucide-react";
import {useEffect,useRef,useState} from "react";
import {useCollection} from "../market-collection";
import {QuoteFreshness} from "../quote-freshness";
import {displayTime} from "@/lib/collection";
import s from "./paper.module.css";

import {fill,money,units} from "./practice-math";
import {useJournal} from "./journal-provider";
import {PracticeHistory} from "./practice-history";
import {PlanEditor} from "./plan-editor";
import {OrderReceipt} from "./receipt";
const peerClose="Position closed in another tab. See practice history for the result.";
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
  const orders=useJournal();
  const entry=orders.open;
  const plans=orders.plans.filter(plan=>plan.positionId===entry?.orderId);
  const solo=orders.receipts.filter(r=>r.action==="open"||r.action==="close");
  const opened=new Map(solo.filter(r=>r.outcome==="opened").map(r=>[r.orderId,r]));
  const journal=solo.flatMap(exit=>{
    const opening=exit.positionId && opened.get(exit.positionId);
    return exit.outcome==="closed" && opening && exit.net!==null
      ? [{net:BigInt(exit.net),opening,closing:exit}] : [];
  });
  const [quantity,setQuantity]=useState("");
  const [price,setPrice]=useState("");
  const qty=entry?.quantity??quantity;
  const [editingPlan,setEditingPlan]=useState(false);
  const [message,setMessage]=useState("");
  const unit=symbol==="XAUUSD"?"troy oz":symbol.slice(0,-3);
  const [usedSaved,setUsedSaved]=useState(false);
  const [copiedPlan,setCopiedPlan]=useState<string|null>(null);
  useEffect(()=>{
    const status=result.current;
    if(message===peerClose && status &&
       (document.activeElement===document.body || status.parentElement?.contains(document.activeElement))) {
      status.focus();
    }
  },[message]);
  // Prices are drafts for one specific revision. Never repurpose another tab's
  // proposed entry as an exit, or an old exit for a replacement position.
  const [draftRevision,setDraftRevision]=useState(orders.previous);
  if(draftRevision!==orders.previous) {
    setDraftRevision(orders.previous);
    setEditingPlan(false);
    setPrice("");
    setQuantity("");
    setUsedSaved(false);
    setCopiedPlan(null);
    setMessage(journal.some(row=>row.opening.orderId===draftRevision)?peerClose:"");
  } else if(copiedPlan && copiedPlan!==plans[0]?.id) {
    setCopiedPlan(null);
    setPrice("");
    setMessage("Exit plan changed. Review the new plan before choosing an exit price.");
  }
  const copied=usedSaved && Boolean(reference && price===reference);
  const current=fill(price,qty);
  const valid=entry ? current.minimum : current.valid;
  const net=entry ? current.proceeds-BigInt(entry.gross)-BigInt(entry.fee) : BigInt(0);
  const positive=net>0;
  const outcome=net===BigInt(0)?"Break even":positive?"Profit":"Loss";
  async function submit() {
    if(editingPlan || !valid || !orders.ready || orders.busy) return;
    const receipt=await orders.submit({action:entry?"close":"open",quantity:qty,price,limit:null});
    if(!receipt) return;
    setCopiedPlan(null);
    if(receipt.outcome!=="opened" && receipt.outcome!=="closed") {
      setPrice("");
      setMessage("Order not applied. Check the latest position and receipt.");
      return;
    }
    setDraftRevision(receipt.orderId);
    setUsedSaved(false);
    if(!entry) {
      requestAnimationFrame(()=>priceInput.current?.focus());
      setPrice("");
      setMessage("Position open. Enter a price to simulate selling all units.");
    } else {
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
        <button className={s.copy} type="button" onClick={()=>{setCopiedPlan(null);setUsedSaved(true);setPrice(reference);setMessage("");}} aria-live="polite" data-copied={copied}>
          {copied?<Check size={17} aria-hidden="true"/>:<ArrowDownToLine size={17} aria-hidden="true"/>}
          {copied?(entry?"Exit price applied":"Entry price applied"):"Use saved price"}
        </button>
      </> : <small>{loading?"Loading saved price…":"Saved price unavailable. Enter an example below."}</small>}
    </div>
    <small>Practice money only. Positions and receipts stay in this browser for each pair. Use example prices.</small>
    {entry && <div className={"trade-scallops "+s.amount}>
        <strong>Open position</strong>
        <p>{entry.quantity} {unit} × ${entry.price}</p>
        <p>Entry including fee {money(BigInt(entry.gross)+BigInt(entry.fee))}</p>
        <OrderReceipt receipt={entry}/>
    </div>}
    {orders.open && <PlanEditor key={orders.open.orderId} positionId={orders.open.orderId} symbol={symbol}
      plans={plans} targetApplied={copiedPlan!==null}
      onEdit={setEditingPlan} disabled={orders.busy || !orders.ready} save={orders.savePlan}
      onUse={plan=>{setCopiedPlan(plan.id);setPrice(plan.target);setMessage("");setUsedSaved(false);priceInput.current?.focus();}}/>}
    <form className={s.practice} onSubmit={e=>{e.preventDefault();submit();}}>
      {!entry && <label>Practice quantity ({unit})
        <input inputMode="decimal" placeholder="0.00" maxLength={18} required value={quantity}
          onChange={e=>setQuantity(e.target.value)}/>
      </label>}
      {!entry && symbol==="XAUUSD" && <div className={s.sizes} role="group" aria-label="Quick quantity in troy ounces">
        {["0.01","0.1","0.5","1"].map(q=><button key={q} type="button" aria-pressed={units(quantity)===units(q)}
          onClick={()=>setQuantity(q)}>{q} oz</button>)}
      </div>}
      <label>{entry?"Exit":"Entry"} price (USD)
        <input ref={priceInput} inputMode="decimal" placeholder="0.00" required maxLength={18} value={price}
          onChange={e=>{setCopiedPlan(null);setUsedSaved(false);setPrice(e.target.value);setMessage("");}}/>
      </label>
      <small>$10,000 entry cap · 0.10% fee each way</small>
      {valid ? <div className={"trade-scallops "+s.amount}>
        <div className={s.line}><span>{entry?"Exit":"Entry"} fee</span><span>{money(current.fee)}</span></div>
        <div className={s.line}><span>{entry?"Net proceeds":"Total cost"}</span><b>{money(entry?current.proceeds:current.cost)}</b></div>
        {entry && <strong className={s.line}><span>{outcome} after fees</span><span>{money(net)}</span></strong>}
      </div> : price && qty ? <small role="alert">Use positive numbers with up to 8 decimal places. Minimum value $0.01. {entry?"":"Include the fee in the entry cap."}</small> : null}
      {editingPlan && <small>Save or cancel your plan changes before closing.</small>}
      <button type="submit" className={s.execute} data-exit={Boolean(entry)} disabled={editingPlan || !valid || !orders.ready || orders.busy} aria-busy={orders.busy}>
        {entry?<LogOut aria-hidden="true" size={20}/>:<Ticket aria-hidden="true" size={21}/>}
        <span>{entry?"Close paper trade":"Open paper trade"}</span>
        <ArrowUpRight aria-hidden="true" size={20}/>
      </button>
    </form>
    <p ref={result} tabIndex={-1} role="status">{message}</p>
    {solo.filter(r=>r.outcome==="conflict"||r.outcome==="invalid").map(row=>
      <OrderReceipt key={row.orderId} receipt={row}/>)}
    <PracticeHistory journal={journal} unit={unit} plans={orders.plans}/>
  </div>;
}
