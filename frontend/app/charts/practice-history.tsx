import type {Receipt} from "./order-events";
import type {Plan} from "./order-journal";
import {money} from "./practice-math";
import {OrderReceipt} from "./receipt";
import {PlanHistory} from "./plan-editor";
import s from "./paper.module.css";

type ClosedPosition = {opening:Receipt; closing:Receipt; net:bigint};

export function PracticeHistory({journal,unit,plans}:{
  journal:readonly ClosedPosition[];
  unit:string;
  plans:readonly Plan[];
}) {
  if (!journal.length) return null;
  return <section className={s.journal} aria-label="Practice history">
      <div className={s.line}><strong>Practice history</strong><b>{money(journal.reduce((total,r)=>total+r.net,BigInt(0)))}</b></div>
      {journal.map(row=><details key={row.closing.orderId}>
        <summary>{row.opening.quantity} {unit} · {money(row.net)} net</summary>
        <p>Entry ${row.opening.price} → Exit ${row.closing.price}</p>
        <p>Before fees {money(BigInt(row.closing.gross)-BigInt(row.opening.gross))}</p>
        <p>Fees {money(BigInt(row.opening.fee)+BigInt(row.closing.fee))} (entry {money(BigInt(row.opening.fee))}, exit {money(BigInt(row.closing.fee))})</p>
        <p>After fees {money(row.net)}</p>
        <OrderReceipt receipt={row.opening}/>
        <OrderReceipt receipt={row.closing}/>
        <PlanHistory plans={plans.filter(plan=>plan.positionId===row.opening.orderId)}/>
      </details>)}
    </section>;
}
