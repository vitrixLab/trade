"use client";

import {Send,CheckCheck} from "lucide-react";
import Link from "next/link";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {OrderFields,modes,type Mode} from "./order-fields";
import s from "./paper.module.css";

type Terms={action:Mode;price:string;quantity:string;limit:string|null;analysis:string};
type Snapshot={status:"pending"|"approved"|"recorded"|"expired"|"rejected";plan_id:string;
  terms:Terms;expires:string;total:string;fee:string;result:"filled"|"unfilled"|"bot_draft"};
const results={filled:"Simulated fill",unfilled:"Limit not reached",bot_draft:"Bot draft · inactive"};

export function WorkspaceTicket({symbol,workspaces}:{symbol:string;workspaces:string[]}) {
  const [selected,setWorkspace]=useState(workspaces[0]);
  const workspace=workspaces.includes(selected)?selected:workspaces[0];
  // Keep the fallback selected if a removed workspace returns during a draft.
  if(selected!==workspace) setWorkspace(workspace);
  if(!workspace) return null;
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
  const submitting=useRef(false);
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
    if(busy || submitting.current) return;
    submitting.current=true;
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
    } finally {
      submitting.current=false;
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
