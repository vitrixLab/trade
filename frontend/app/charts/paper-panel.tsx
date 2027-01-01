import Link from "next/link";
import {type SiteAccess} from "@/lib/server-access";
import {createHash} from "node:crypto";
import {directLoopback} from "@/lib/practice-loopback";
import {isAbsolute} from "node:path";
import {cookies,headers} from "next/headers";
import {JournalProvider} from "./journal-provider";
import {Practice} from "./practice";
import {DemoTicket} from "./demo-ticket";
import s from "./paper.module.css";

export async function PaperPanel({symbol,children,access}:{access:SiteAccess;symbol:string;children:React.ReactNode}) {
  const scope=access.role==="user" ? createHash("sha256").update("practice-session:"+
    (await cookies()).get("trade_web_session")!.value).digest("hex") : access.role;
  const path=process.env.PRACTICE_RECEIPTS_DB;
  const mirror=!!path && isAbsolute(path) && !/^[/\\]{2}/.test(path) &&
    !process.env.VERCEL && !process.env.NETLIFY && !process.env.VERCEL_ENV &&
    directLoopback(await headers());
  return <aside className={"related-rail "+s.rail} aria-label="Paper trading">
    <section id="paper-trading" tabIndex={-1} className={s.panel}>
      <header><h2>Paper trading</h2><span>Simulation</span></header>
      <JournalProvider key={scope+":"+symbol} scope={scope} symbol={symbol} mirror={mirror}>
      <Practice symbol={symbol}/>
      {access.role==="demo" && <>
        <h3 className={s.workspace}>Demo order ticket</h3>
        <DemoTicket key={symbol}/>
      </>}
      </JournalProvider>
      <footer><Link href="/terms#paper-trading">Paper rules</Link><Link href="/terms#market-data">Data credits</Link></footer>
    </section>
    {children}
  </aside>;
}
