"use client";

import {Send,CheckCheck} from "lucide-react";
import {fill,money,units} from "./practice-math";
import {ModeIcon} from "./mode-icon";
import Link from "next/link";
import {useEffect,useState,type FormEvent} from "react";
import s from "./paper.module.css";

const modes={buy:"Buy",bid:"Bid",ask:"Ask",bot:"Bot"};
type Mode=keyof typeof modes;
type Terms={action:Mode;price:string;quantity:string;limit:string|null;analysis:string};
type Snapshot={status:"pending"|"approved"|"recorded"|"expired"|"rejected";plan_id:string;
  terms:Terms;expires:string;total:string;fee:string;result:"filled"|"unfilled"|"bot_draft"};
const results={filled:"Simulated fill",unfilled:"Limit not reached",bot_draft:"Bot draft · inactive"};
const amount={required:true,inputMode:"decimal",pattern:"(0|[1-9][0-9]{0,8})([.][0-9]{1,8})?",placeholder:"0.00"} as const;

export function Ticket({symbol,workspaces}:{symbol:string;workspaces:string[]}) {
  const [workspace,setWorkspace]=useState(workspaces[0]);
  return <>
    {workspaces.length>1 && <label>Workspace<select value={workspace} onChange={e=>setWorkspace(e.target.value)}>
      {workspaces.map(id=><option key={id}>{id}</option>)}
    </select></label>}
    <Exercise key={workspace+":"+symbol} workspace={workspace} symbol={symbol}/>
  </>;
}

function Exercise({workspace,symbol}:{workspace:string;symbol:string}) {
  const [mode,setMode]=useState<Mode>("buy");
  const [record,setRecord]=useState<Snapshot|null>(null);
  const [editing,setEditing]=useState(false);
  const [busy,setBusy]=useState(true);
  const [error,setError]=useState("");
  const [revision,refresh]=useState(0);
  const [expired,setExpired]=useState(false);
  const base="/workspaces/"+encodeURIComponent(workspace);
  const path="/api/v1"+base+"/paper/"+symbol;

  useEffect(()=>{
    const controller=new AbortController();
    async function read(){
      try {
        const res=await fetch(path,{cache:"no-store",signal:controller.signal,redirect:"error"});
        if(!res.ok) {
          if(res.status===403) throw Error("An analyst or owner account is required.");
          throw Error("Cannot verify the latest analysis.");
        }
        const data=await res.json();
        if(controller.signal.aborted) return;
        setError("");
        setRecord(data.status==="empty"?null:data);
        setEditing(data.status==="empty");
        setExpired(false);
      } catch(e) {
        if(!controller.signal.aborted) setError(e instanceof Error?e.message:"Approval unavailable.");
      } finally {
        if(!controller.signal.aborted) setBusy(false);
      }
    }
    void read();
    return ()=>controller.abort();
  },[path,revision]);

  useEffect(()=>{
    if(record?.status!=="approved") return;
    const timer=setTimeout(()=>setExpired(true),Math.max(0,Date.parse(record.expires)-Date.now()));
    return ()=>clearTimeout(timer);
  },[record]);

  function reload(){
    setBusy(true);
    refresh(n=>n+1);
  }

  async function send(body:Terms|{plan_id:string},confirm=false){
    if(busy) return;
    setBusy(true);
    setError("");
    try {
      const res=await fetch(path+(confirm?"/confirm":""),{
        method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),redirect:"error"
      });
      if(!res.ok){
        if(res.status===422 && !confirm){
          setError("Check the amounts. Each exercise must fit the $10,000 cap including fees.");
          setBusy(false);
          return;
        }
        throw Error();
      }
      reload();
    } catch {
      setEditing(false);
      setRecord(null);
      setError("Unable to verify the result. Refresh before retrying.");
      setBusy(false);
    }
  }
  function propose(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const data=new FormData(e.currentTarget);
    void send({action:mode,analysis:String(data.get("analysis")).trim(),quantity:String(data.get("quantity")),
      price:String(data.get("price")),limit:mode==="buy"?null:String(data.get("limit"))});
  }
  const approved=record?.status==="approved" && !expired && !error;
  return <>
    <div role="status">{busy?"Checking workspace…":error}</div>
    {editing ? <form onSubmit={propose}>
      <fieldset disabled={busy}>
        <legend>Propose a scenario</legend>
        <OrderFields mode={mode} setMode={setMode}/>
        <label>Analysis<textarea name="analysis" required minLength={8} maxLength={500} rows={3}/></label>
        <small>$10,000 cap · 0.10% fee</small>
        {record && <small>A new submission replaces the previous exercise.</small>}
        <button type="submit" className={s.cta}><Send size={16} aria-hidden="true"/>Submit for review</button>
        {record && <button type="button" onClick={reload}>Cancel</button>}
      </fieldset>
    </form> : record && !error && <>
      <strong>{modes[record.terms.action]} · {expired?"expired":record.status}</strong>
      <p>{record.terms.analysis}</p>
      <div className={"trade-scallops "+s.amount}>
        <div>{record.terms.quantity} × ${record.terms.price}</div>
        {record.terms.limit && <div>Limit ${record.terms.limit}</div>}
        <strong>{record.status==="recorded"?"":"Preview · "}{results[record.result]}</strong>
        <div>{record.terms.action==="ask"?"Net proceeds":"Total"} ${record.total} · Fee ${record.fee}</div>
      </div>
      {record.status!=="recorded" && <small>Valid until {new Date(record.expires).toLocaleString()}</small>}
      {record.status!=="recorded" && <button className={s.cta} disabled={busy || !approved}
        onClick={()=>send({plan_id:record.plan_id},true)}>
        <CheckCheck size={18} aria-hidden="true"/>{record.terms.action==="bot"?"Save inactive bot":"Confirm paper replay"}
      </button>}
      <button disabled={busy} onClick={()=>setEditing(true)}>New analysis</button>
    </>}
    {!editing && <button disabled={busy} onClick={reload}>Refresh status</button>}
    <Link href={base+"/reviews"}>Workspace reviews</Link>
  </>;
}

function OrderFields({mode,setMode}:{mode:Mode;setMode:(value:Mode)=>void}) {
  return <>
        <div className={s.actions}>{(Object.keys(modes) as Mode[]).map(action=>
          <button key={action} type="button" aria-pressed={mode===action} onClick={()=>setMode(action)}><ModeIcon label={modes[action]}/>{modes[action]}</button>)}</div>
        {mode==="bid" && <p>Simulate buying at the example price if it is at or below your bid limit.</p>}
        {mode==="ask" && <p>Simulate selling at the example price if it is at or above your ask limit. The fee reduces your proceeds.</p>}
        {mode==="bot" && <p>Draft only. No monitoring or execution.</p>}
        <label>Quantity<input {...amount} name="quantity"/></label>
        <label>Example price (USD)<input {...amount} name="price"/></label>
        {mode!=="buy" && <label>{mode==="bot"?"Bot threshold":mode==="ask"?"Ask limit":"Bid limit"} (USD)<input {...amount} name="limit"/></label>}
  </>;
}

// No workspace ID, session token, storage or network requests in this exercise.
export function DemoTicket() {
  const [mode,setMode]=useState<Mode>("buy");
  const [result,setResult]=useState("");
  function simulate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data=new FormData(event.currentTarget);
    const price=String(data.get("price"));
    const quantity=String(data.get("quantity"));
    const limitText=String(data.get("limit"));
    const limit=units(limitText);
    const sample=fill(price,quantity);
    if(!sample.valid || (mode!=="buy" && !fill(limitText,quantity).valid)) {
      setResult("Use positive amounts worth at least $0.01 and at most $10,000 including fees.");
    } else if(mode==="bot") {
      setResult("Bot draft only. No monitoring or execution.");
    } else if((mode==="bid" && units(price)>limit) || (mode==="ask" && units(price)<limit)) {
      const reason=mode==="bid"?"above your maximum buy price":"below your minimum sell price";
      setResult(`Limit not reached. $${price} is ${reason} of $${limitText}. No simulated fill or fee.`);
    } else {
      const sale=mode==="ask";
      const total=sale?"Net proceeds "+money(sample.proceeds):"Total "+money(sample.cost);
      const comparison=mode==="buy"?"":` (${units(price)===limit?"at":sale?"above":"below"} your $${limitText} limit)`;
      setResult(`Simulated fill. ${sale?"Sold":"Bought"} ${quantity} at $${price} each${comparison}. `+
        `Gross ${money(sample.gross)} ${sale?"minus":"plus"} ${money(sample.fee)} fee. ${total}.`);
    }
  }
  return <form onSubmit={simulate} onChange={()=>setResult("")}>
    <fieldset>
      <legend>Try an example order</legend>
      <OrderFields mode={mode} setMode={value=>{setMode(value);setResult("");}}/>
      <small>Demo only. $10,000 cap, 0.10% fee. No order or balance changes.</small>
      <button className={s.cta} type="submit"><CheckCheck size={16} aria-hidden="true"/>
        {mode==="bot"?"Preview draft":"Simulate "+modes[mode].toLowerCase()}</button>
      <div role="status">{result}</div>
    </fieldset>
  </form>;
}
