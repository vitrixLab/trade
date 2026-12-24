import { ResearchShell } from "./shell";
import { catalog, observations } from "./fixtures";
import { Explorer } from "./explorer";
import styles from "./research.module.css";

export const metadata = {title:"Macroeconomics Research · Finance Research+"};

export default function Macro() {
  return <ResearchShell>
    <header className={styles.macro}>
      <small>Finance Research+ · Simulation</small>
      <h1>Macroeconomics Research</h1>
      <p>Rates and yields from fictional institutions · UTC</p>
    </header>
    <Explorer catalog={catalog} observations={observations}/>
  </ResearchShell>;
}
