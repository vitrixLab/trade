import {units} from "./practice-math";
import {calculate,type Intent,type Receipt} from "./order-events";

export type Command = Intent & {previous:string|null};
type Stage = "requested"|"completed"|"rejected"|"compensated";
type Event = Omit<Receipt,"outcome"> & {outcome:Receipt["outcome"]|"pending"} & {stage:Stage;eventId:string;journalId:string};
type RequestRow = {mirror?:boolean;command:Command;receipt?:Receipt;sequence?:number;symbol:string};
export type Plan = {
  id:string;positionId:string;symbol:string;previousId:string|null;
  at:number;target:string;stop:string;notes:string;
};
export type Snapshot = {browserOnly:boolean;plans:Plan[];open:Receipt|null; previous:string|null; receipts:Receipt[]};

export function openJournal(scope:string) {
  return new Promise<IDBDatabase>((resolve,reject)=>{
    const request=indexedDB.open("paper-orders-v1:"+scope,1);
    request.onupgradeneeded=()=>{
      const db=request.result;
      const orders=db.createObjectStore("orders",{keyPath:"sequence",autoIncrement:true});
      orders.createIndex("id","command.orderId",{unique:true});
      orders.createIndex("symbol","symbol");
      db.createObjectStore("events",{autoIncrement:true});
      db.createObjectStore("outbox",{autoIncrement:true});
      db.createObjectStore("meta").add(crypto.randomUUID(),"journalId");
    };
    request.onerror=()=>reject(request.error);
    request.onsuccess=()=>resolve(request.result);
  });
}

function read<T>(req:IDBRequest<T>) {
  return new Promise<T>((resolve,reject)=>{
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

// Only await IndexedDB requests here. A commit, not an individual write, is the acknowledgement.
function transact<T>(db:IDBDatabase,stores:string[],work:(tx:IDBTransaction)=>Promise<T>) {
  return new Promise<T>((resolve,reject)=>{
    const tx=db.transaction(stores,"readwrite",{durability:"strict"});
    let value:T;
    tx.oncomplete=()=>resolve(value);
    tx.onabort=()=>reject(tx.error??new Error("Journal write aborted"));
    work(tx).then(v=>{value=v;},error=>{
      try {tx.abort();} catch {/* Already aborted by IndexedDB. */}
      reject(error);
    });
  });
}

async function append(tx:IDBTransaction,receipt:Receipt | (Intent & {outcome:"pending";gross:string;fee:string;net:null}),stage:Stage,mirror:boolean) {
  const journalId:string=await read(tx.objectStore("meta").get("journalId"));
  const event:Event={...receipt,journalId,eventId:crypto.randomUUID(),stage};
  tx.objectStore("events").add(event);
  if(mirror) tx.objectStore("outbox").add(event);
}

const stores=["orders","events","outbox","meta"];
// Step 1 reserves a durable sequence. A retry must carry exactly the original command.
export function reserve(db:IDBDatabase,command:Command,mirror:boolean) {
  return transact(db,stores,async tx=>{
    const orders=tx.objectStore("orders");
    const existing:RequestRow|undefined=await read(orders.index("id").get(command.orderId));
    if(existing) {
      const fields=Object.keys(existing.command) as (keyof Command)[];
      if(fields.length!==Object.keys(command).length || fields.some(key=>existing.command[key]!==command[key]))
        throw Error("Order ID conflict");
      return;
    }
    const {previous,...intent}=command;
    if(previous!==null && typeof previous!=="string") throw Error("Bad revision");
    // The opening command fixes delivery policy for the whole position.
    // A different tab or a later restart cannot opt in a browser-only order.
    if(intent.action==="close" && intent.positionId) {
      const parent:RequestRow|undefined=await read(orders.index("id").get(intent.positionId));
      mirror=parent?.mirror===true;
    }
    orders.add({command,symbol:intent.symbol,mirror});
    await append(tx,{...intent,outcome:"pending",gross:"0",fee:"0",net:null},"requested",mirror);
  });
}

// Step 2 serializes competing tabs and resumes requests interrupted after reservation.
// A stale position cancels the reservation via a compensating event; no balance is mutated.
export function settle(db:IDBDatabase,symbol:string):Promise<Snapshot> {
  return transact(db,stores,async tx=>{
    const orders=tx.objectStore("orders");
    const rows:RequestRow[]=await read(orders.index("symbol").getAll(symbol));
    let open:Receipt|null=null;
    let previous:string|null=null;
    const receipts:Receipt[]=[];
    for(const row of rows) {
      const {previous:expected,...intent}=row.command;
      if(!row.receipt) {
        if(row.mirror===undefined) {
          // Legacy pending rows have no policy. Only an existing queued request proves opt-in.
          const queued=await read(tx.objectStore("outbox").getAll());
          row.mirror=queued.some(event=>event.orderId===intent.orderId && event.stage==="requested");
        }
        const stale=(intent.action==="open"||intent.action==="close") && expected!==previous;
        const receipt:Receipt=stale
          ? {...intent,outcome:"conflict",gross:"0",fee:"0",net:null}
          : calculate(intent,open);
        row.receipt=receipt;
        orders.put(row);
        await append(tx,receipt,receipt.outcome==="conflict"?"compensated":
          receipt.outcome==="invalid"?"rejected":"completed",row.mirror);
      }
      const result=row.receipt;
      if(result.outcome==="opened"||result.outcome==="closed") {
        open=result.outcome==="opened"?result:null;
        previous=result.orderId;
      }
      receipts.push(result);
    }
    const plans:Plan[]=await read(tx.objectStore("meta").get("plans:"+symbol))??[];
    return {browserOnly:rows.some(row=>!row.mirror),open,previous,receipts:receipts.reverse(),plans};
  });
}

// Plans are versioned separately from execution. Serialize with the order
// reservation so a pending close always wins over a later edit.
export function revise(db:IDBDatabase,plan:Plan) {
  return transact(db,stores,async tx=>{
    const meta=tx.objectStore("meta");
    const key="plans:"+plan.symbol;
    const revisions:Plan[]=await read(meta.get(key))??[];
    const existing=revisions.find(row=>row.id===plan.id);
    if(existing) {
      const fields=Object.keys(existing) as (keyof Plan)[];
      if(fields.length!==Object.keys(plan).length || fields.some(k=>existing[k]!==plan[k]))
        throw Error("This revision ID was already used.");
      return;
    }
    const rows:RequestRow[]=await read(tx.objectStore("orders").index("symbol").getAll(plan.symbol));
    const position=rows.reverse().find(row=>!row.receipt || row.receipt.outcome==="opened" || row.receipt.outcome==="closed");
    if(position?.receipt?.outcome!=="opened" || position.receipt.orderId!==plan.positionId)
      throw Error("The position changed. Check its receipt before editing.");
    const current=revisions.find(row=>row.positionId===plan.positionId);
    if((current?.id??null)!==plan.previousId)
      throw Error("Another tab changed the plan. Cancel and reopen it to review the latest revision.");
    if(plan.target && plan.stop && units(plan.stop)>=units(plan.target)) throw Error("Stop must be below target.");
    if(plan.notes.length>300 || [plan.target,plan.stop].some(value=>value!=="" && units(value)<=BigInt(0)))
      throw Error("Check the plan prices and notes.");
    meta.put([plan,...revisions],key);
    if(position.mirror) {
      const {id,positionId,symbol,previousId,at,target,stop}=plan;
      const journalId:string=await read(meta.get("journalId"));
      tx.objectStore("outbox").add({journalId,id,positionId,symbol,previousId,at,target,stop});
    }
  });
}

// Recover every interrupted reservation, even if the next visit uses a different pair.
export async function recover(db:IDBDatabase) {
  const rows:RequestRow[]=await read(db.transaction("orders").objectStore("orders").getAll());
  const symbols=new Set(rows.filter(row=>!row.receipt).map(row=>row.symbol));
  for(const symbol of Array.from(symbols)) await settle(db,symbol);
  return symbols.size>0;
}

// Delivery is at least once. A lost HTTP response leaves the same event ID for replay.
export async function flush(db:IDBDatabase) {
  const blocked=new Set<string>();
  let after:IDBKeyRange|undefined;
  for(;;) {
    const cursor=await read(db.transaction("outbox").objectStore("outbox").openCursor(after));
    if(!cursor) return blocked.size===0;
    // Never send a descendant past its rejected parent. Other positions may progress.
    const chain=cursor.value.positionId??cursor.value.orderId;
    if(blocked.has(chain)) {
      after=IDBKeyRange.lowerBound(cursor.key,true);
      continue;
    }
    const url="previousId" in cursor.value ? "/api/practice-plans" : "/api/practice-receipts";
    const response=await fetch(url,{
      method:"POST",credentials:"omit",redirect:"error",signal:AbortSignal.timeout(8000),
      headers:{"Content-Type":"application/json"},body:JSON.stringify(cursor.value)
    });
    if(response.status===400 || response.status===409) {
      blocked.add(chain);
      after=IDBKeyRange.lowerBound(cursor.key,true);
      continue;
    }
    if(response.status!==200 && response.status!==201) throw Error("Mirror unavailable");
    await transact(db,["outbox"],async tx=>{await read(tx.objectStore("outbox").delete(cursor.key));});
  }
}
