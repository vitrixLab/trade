import marketsData from "./equity-markets.json";
import snapshot from "./gdp.json";
import {readAccess} from "@/lib/server-access";
import {Stocks} from "./stocks";
import Link from "next/link";
import {markets,ResearchShell} from "../shell";
import {DollarIndex,Economies,Exchanges} from "./panels";
import styles from "./markets.module.css";

export const metadata = {title:"Global Markets · Finance Research+"};
const sections = {gdp:"GDP",exchanges:"Stock exchanges",dxy:"USD index"};

export default async function GlobalMarkets({searchParams}:{searchParams:Promise<{view?:string}>}) {
  const {view} = await searchParams;
  const active = view==="exchanges" || view==="dxy" ? view : "gdp";
  return <ResearchShell globalMarkets>
    <h1>Global Markets</h1>
    <nav className={styles.tabs} aria-label="Global market sections">
      {Object.entries(sections).map(([id,label])=><Link key={id}
        href={id==="gdp" ? markets : markets+"?view="+id}
        aria-current={active===id ? "page" : undefined}>{label}</Link>)}
    </nav>
    {active==="gdp" ? <Economies snapshot={snapshot}/> : active==="exchanges" ? <><Stocks markets={marketsData} demo={(await readAccess()).role==="demo"}/><Exchanges/></> : <DollarIndex/>}
  </ResearchShell>;
}
