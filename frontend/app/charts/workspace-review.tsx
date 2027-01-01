import {KeyRound} from "lucide-react";
import Link from "next/link";
import {type SiteAccess} from "@/lib/server-access";
import {withDestination} from "@/lib/access";
import {WorkspaceTicket} from "./workspace-ticket";
import s from "./paper.module.css";

export function WorkspaceReview({symbol,access}:{symbol:string;access:SiteAccess}) {
  if(access.role==="demo") return null;
  const workspaces=access.needsSetup ? [] : access.workspaceIds ?? [];
  const next="/charts?pair="+symbol;
  return <section className={s.review} aria-labelledby="workspace-review">
    <div className={s.reviewRow}>
      <h3 id="workspace-review">Workspace review</h3>
      {!workspaces.length && <p>Saving requires independent approval.</p>}
      {!workspaces.length && <Link href={access.role==="public"?withDestination("/login",next):"/account"}
        aria-label={access.role==="public"?"Sign in for workspace review":"View account"}>
        <KeyRound aria-hidden="true" size={15}/>{access.role==="public"?"Sign in":"View account"}
      </Link>}
    </div>
    {workspaces.length > 0 && <div className={s.panel}>
      <WorkspaceTicket key={symbol} symbol={symbol} workspaces={workspaces}/>
    </div>}
  </section>;
}
