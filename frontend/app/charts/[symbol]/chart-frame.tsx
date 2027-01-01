"use client";

import {useEffect,useState,useSyncExternalStore} from "react";
import {PlotLoading} from "./plot-loading";
import s from "./chart.module.css";

const subscribe=()=>()=>{};

export function ChartFrame({src,title}:{src:string;title:string}) {
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [state,setState]=useState<"loading"|"ready"|"slow"|"failed">("loading");
  const [attempt,setAttempt]=useState(0);
  useEffect(()=>{
    if(state!=="loading") return;
    const timer=setTimeout(()=>setState("slow"),15000);
    return ()=>clearTimeout(timer);
  },[state,attempt]);
  return <div className={s.frame}>
      {hydrated && <iframe tabIndex={state==="slow" || state==="failed"?-1:undefined} key={attempt} title={title} src={src} sandbox="allow-scripts allow-same-origin"
        referrerPolicy="no-referrer" onLoad={()=>setState("ready")} onError={()=>setState("failed")}
        onFocus={()=>setState(current=>current==="loading"?"ready":current)}/>}
      {state==="loading" && <PlotLoading label="Loading TradingView chart"/>}
      {(state==="slow" || state==="failed") && <div className={s.frameNotice} role="status">
        {state==="slow"?"TradingView is taking longer than expected.":"Chart unavailable."}
        <button onClick={()=>{setAttempt(n=>n+1);setState("loading");}}>Retry</button>
      </div>}
  </div>;
}
