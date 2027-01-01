"use client";
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from "react";
import {flush,openJournal,recover,reserve,revise,settle,type Plan,type Command,type Snapshot} from "./order-journal";
import {loopbackName} from "@/lib/practice-loopback";
import {PracticeSyncStatus,type SyncState} from "./practice-sync-status";
import type {Intent,Receipt} from "./order-events";

type Input=Pick<Intent,"action"|"quantity"|"price"|"limit">;
type Journal=Snapshot & {savePlan:(plan:Plan)=>Promise<void>;ready:boolean;busy:boolean;submit:(input:Input)=>Promise<Receipt|null>};
const Context=createContext<Journal|null>(null);
export function useJournal() {
  const value=useContext(Context);
  if(!value) throw Error("Practice journal is missing");
  return value;
}

export function JournalProvider({symbol,scope,mirror:eligible,children}:{
  symbol:string;scope:string;mirror:boolean;children:ReactNode;
}) {
  const mirror=eligible && typeof window!=="undefined" && loopbackName(window.location.hostname);
  const [snapshot,setSnapshot]=useState<Snapshot|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState(false);
  const [sync,setSync]=useState<SyncState>("pending");
  const [revision,retry]=useState(0);
  const session=useRef<{db:IDBDatabase;channel?:BroadcastChannel;sync:()=>void}|null>(null);
  const pending=useRef<Command|null>(null);
  const lock=useRef(false);

  useEffect(()=>{
    let active=true, flushing=false, again=false;
    let db:IDBDatabase|undefined;
    const channel=typeof BroadcastChannel==="undefined"?undefined:new BroadcastChannel("practice:"+scope);
    async function deliver() {
      if(!mirror||!db||!active) return;
      if(flushing) {again=true;return;}
      flushing=true;
      setSync("pending");
      try {
        let synced;
        do {again=false;synced=await flush(db);} while(again && active);
        if(active) setSync(synced?"saved":"conflict");
      } catch {if(active) setSync("offline");}
      finally {flushing=false;}
    }
    async function load() {
      try {
        if(!db || !active || pending.current) return;
        const state=await settle(db,symbol);
        if(!active) return;
        if(!lock.current && !pending.current) {
          setSnapshot(state);
          setError(false);
        }
        void deliver();
      } catch { if(active) setError(true); }
    }
    async function start() {
      try {
        db=await openJournal(scope);
        if(!active) {db.close();return;}
        // Only an explicit Retry starts a new effect with a failed command.
        if(pending.current) await reserve(db,pending.current,mirror);
        const recovered=await recover(db);
        if(!active) return;
        if(recovered || pending.current) channel?.postMessage("updated");
        pending.current=null;
        session.current={db,channel,sync:deliver};
        if(channel) channel.onmessage=load;
        await load();
      } catch {if(active) setError(true);}
    }
    void start();
    window.addEventListener("online",deliver);
    window.addEventListener("focus",load);
    return ()=>{
      active=false;
      session.current=null;
      channel?.close();
      db?.close();
      window.removeEventListener("online",deliver);
      window.removeEventListener("focus",load);
    };
  },[symbol,scope,mirror,revision]);

  async function savePlan(plan:Plan) {
    const current=session.current;
    if(!current || !snapshot || error || lock.current || pending.current)
      throw Error("Wait for the current order to finish.");
    if(plan.symbol!==symbol || plan.positionId!==snapshot.open?.orderId)
      throw Error("Check the latest position before editing.");
    lock.current=true;
    setBusy(true);
    try {
      await revise(current.db,plan);
      if(current!==session.current) return;
      current.channel?.postMessage("updated");
      current.sync();
    } finally {
      try {
        const latest=await settle(current.db,symbol);
        if(current===session.current) setSnapshot(latest);
      } finally {lock.current=false;setBusy(false);}
    }
  }

  async function submit(input:Input) {
    const current=session.current;
    if(!snapshot||!current||lock.current||error||pending.current) return null;
    lock.current=true;
    setBusy(true);
    try {
      const orderId=crypto.randomUUID();
      const command:Command={...input,symbol,orderId,at:Date.now(),previous:snapshot.previous,
        positionId:input.action==="open"?orderId:input.action==="close"?snapshot.open?.orderId??null:null};
      pending.current=command;
      await reserve(current.db,command,mirror);
      const state=await settle(current.db,symbol);
      if(current!==session.current) return null;
      const receipt=state.receipts.find(row=>row.orderId===orderId);
      if(!receipt) throw Error("Missing receipt");
      pending.current=null;
      setSnapshot(state);
      current.channel?.postMessage("updated");
      current.sync();
      return receipt;
    } catch {if(current===session.current) setError(true);return null;}
    finally {lock.current=false;setBusy(false);}
  }
  return <Context.Provider value={{browserOnly:snapshot?.browserOnly??false,open:snapshot?.open??null,previous:snapshot?.previous??null,
    receipts:snapshot?.receipts??[],plans:snapshot?.plans??[],savePlan,busy,ready:!!snapshot&&!error,submit}}>
    <PracticeSyncStatus
      state={error?"unconfirmed":!snapshot?"checking":mirror?sync:"browser"}
      browserOnly={snapshot?.browserOnly??false}
      onRetryRecording={()=>retry(n=>n+1)}
      onRetrySync={()=>session.current?.sync()}/>
    {children}
  </Context.Provider>;
}
