"use client";

import {CheckCheck} from "lucide-react";
import {useState,type FormEvent} from "react";
import {OrderReceipt} from "./receipt";
import {useJournal} from "./journal-provider";
import {fill,money,units} from "./practice-math";
import {OrderFields,modes,type Mode} from "./order-fields";
import s from "./paper.module.css";

// Demo orders have receipts but never enter the member review workflow.
export function DemoTicket() {
  const orders=useJournal();
  const receipts=orders.receipts.filter(r=>r.action!=="open"&&r.action!=="close");
  const [mode,setMode]=useState<Mode>("buy");
  const [result,setResult]=useState("");
  async function simulate(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(result) return;
    const data=new FormData(event.currentTarget);
    const price=String(data.get("price"));
    const quantity=String(data.get("quantity"));
    const limitText=String(data.get("limit")??"");
    const receipt=await orders.submit({action:mode,quantity,price,limit:mode==="buy"?null:limitText});
    if(!receipt) return;
    const limit=units(limitText);
    const sample=fill(price,quantity);
    if(receipt.outcome==="invalid" || receipt.outcome==="conflict") {
      setResult("Use positive amounts worth at least $0.01 and at most $10,000 including fees.");
    } else if(receipt.outcome==="draft") {
      setResult("Bot draft only. No monitoring or execution.");
    } else if(receipt.outcome==="unfilled") {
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
    <fieldset disabled={orders.busy || !orders.ready}>
      <legend>Try an example order</legend>
      <OrderFields mode={mode} setMode={value=>{setMode(value);setResult("");}}/>
      <small>Demo only. $10,000 cap, 0.10% fee. No order or balance changes.</small>
      <button disabled={!!result} className={s.cta} type="submit"><CheckCheck size={16} aria-hidden="true"/>
        {mode==="bot"?"Preview draft":"Simulate "+modes[mode].toLowerCase()}</button>
      <div role="status">{result}</div>
      {result && <button type="button" onClick={()=>setResult("")}>New example order</button>}
    </fieldset>
    {receipts.length>0 && <section aria-label="Demo order receipts">
      <strong>Order receipts ({receipts.length})</strong>
      {receipts.map(row=><OrderReceipt key={row.orderId} receipt={row}/>)}
    </section>}
  </form>;
}
