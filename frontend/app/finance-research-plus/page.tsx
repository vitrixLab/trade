import { ResearchShell } from "./shell";
import { catalog, observations } from "./fixtures";
import { Explorer } from "./explorer";

export const metadata = {title:"Macroeconomics Research · Finance Research+"};

export default function Macro() {
  return <ResearchShell>
    <h1>Macroeconomics Research</h1>
    <p>Local pilot · Simulated rates and yields from fictional institutions. All dates are in UTC.</p>
    <Explorer catalog={catalog} observations={observations}/>
  </ResearchShell>;
}
