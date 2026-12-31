import Link from "next/link";
import {readAccess} from "@/lib/server-access";
import {withDestination} from "@/lib/access";
import {Ticket} from "./ticket";
import s from "./paper.module.css";

export async function PaperPanel({symbol,children}:{symbol:string;children:React.ReactNode}) {
  const access=await readAccess();
  const workspaces=access.needsSetup ? [] : access.workspaceIds ?? [];
  const next="/charts?pair="+symbol;
  return <aside className={"related-rail "+s.rail} aria-label="Paper trading">
    <section className={s.panel}>
      <header><h2>Paper trading</h2><span>Simulation</span></header>
      <strong>{symbol} · USD</strong>
      {workspaces.length ? <Ticket key={symbol} symbol={symbol} workspaces={workspaces}/> : <>
        <div className={s.actions}>
          {["Buy","Bid","Ask","Bot"].map(label=><button key={label} disabled>{label}</button>)}
        </div>
        <p>Requires a workspace and independent approval.</p>
        <Link className={s.cta} href={access.role==="public"?withDestination("/login",next):"/account"}>
          {access.role==="public"?"Sign in for paper trading":"View account"}
        </Link>
      </>}
      <footer><Link href="/terms#paper-trading">Paper rules</Link><Link href="/terms#market-data">Data credits</Link></footer>
    </section>
    {children}
  </aside>;
}
