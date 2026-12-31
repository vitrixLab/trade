import {KeyRound} from "lucide-react";
import {ModeIcon} from "./mode-icon";
import Link from "next/link";
import {readAccess} from "@/lib/server-access";
import {withDestination} from "@/lib/access";
import {DemoTicket} from "./ticket";
import {Practice} from "./practice";
import {Ticket} from "./ticket";
import s from "./paper.module.css";

export async function PaperPanel({symbol,children}:{symbol:string;children:React.ReactNode}) {
  const access=await readAccess();
  const workspaces=access.needsSetup ? [] : access.workspaceIds ?? [];
  const next="/charts?pair="+symbol;
  return <aside className={"related-rail "+s.rail} aria-label="Paper trading">
    <section id="paper-trading" tabIndex={-1} className={s.panel}>
      <header><h2>Paper trading</h2><span>Simulation</span></header>
      <Practice key={symbol} symbol={symbol}/>
      <h3 className={s.workspace}>{access.role==="demo"?"Demo order ticket":"Workspace review"}</h3>
      {access.role==="demo" ? <DemoTicket key={symbol}/> : workspaces.length ? <Ticket key={symbol} symbol={symbol} workspaces={workspaces}/> : <>
        <div className={s.actions}>
          {["Buy","Bid","Ask","Bot"].map(label=><button key={label} disabled><ModeIcon label={label}/>{label}</button>)}
        </div>
        <p>Saving a scenario requires a workspace and independent approval.</p>
        <Link className={s.cta} href={access.role==="public"?withDestination("/login",next):"/account"}>
          <KeyRound aria-hidden="true" size={17}/>{access.role==="public"?"Sign in for workspace review":"View account"}
        </Link>
      </>}
      <footer><Link href="/terms#paper-trading">Paper rules</Link><Link href="/terms#market-data">Data credits</Link></footer>
    </section>
    {children}
  </aside>;
}
