"use client";

import {useEffect,useState,useSyncExternalStore} from "react";
import {ChartLoading} from "@/app/chart-loading";
import s from "@/app/chart-loading.module.css";

const subscribe=()=>()=>{};

export function ChartFrame({src,title}:{src:string;title:string}) {
  // Mount the frame with its event handlers so fast loads cannot beat hydration.
  const hydrated=useSyncExternalStore(subscribe,()=>true,()=>false);
  const [pending,setPending]=useState(true);
  const [intro,setIntro]=useState(true);
  useEffect(()=>{
    const timer=setTimeout(()=>setIntro(false),3000);
    return ()=>clearTimeout(timer);
  },[]);
  useEffect(()=>{
    if (!pending) return;
    // A blocked cross-origin frame may never signal completion.
    const timeout=setTimeout(()=>setPending(false),15000);
    return ()=>clearTimeout(timeout);
  },[pending]);
  return <div className={s.frame}>
    {hydrated && <iframe title={title} src={src} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      referrerPolicy="no-referrer" onLoad={()=>setPending(false)} onError={()=>setPending(false)}
      onFocus={()=>{setPending(false);setIntro(false);}}/>}
    {(pending || intro) && <div className={pending?s.overlay:s.intro}><ChartLoading shape="candles" label={pending?"Loading TradingView chart":"Drawing chart"}/></div>}
  </div>;
}
