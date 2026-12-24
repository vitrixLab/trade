"use client";

import { useEffect, useLayoutEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Only a detail-to-parent transition should move focus. No persistent reading history.
let previous = "";
export function ReadingLocation() {
  const pathname = usePathname();
  useLayoutEffect(()=>{
    return ()=>{previous = pathname;};
  },[pathname]);
  return null;
}

export function ReadingReturn({ready=true}:{ready?:boolean}) {
  const list = usePathname();
  const query = useSearchParams();
  const [missing,setMissing] = useState<string>();
  const results = list + "?" + query.toString();
  useEffect(()=>{
    if (!ready || !previous.startsWith(list+"/")) return;
    const id = previous.slice(list.length+1);
    if (!id || id.includes("/") || (list==="/blog" && ["write","community"].includes(id))) return;
    const link = document.getElementById("read-"+id);
    const target = link ?? document.getElementById("reading-results");
    if (!target) return;
    const frame=requestAnimationFrame(()=>{
      previous = "";
      if (document.activeElement !== document.body && document.activeElement !== target) return;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:"center"});
      setMissing(link ? undefined : results);
    });
    return ()=>cancelAnimationFrame(frame);
  },[list,results,ready]);
  return <p id="reading-results" tabIndex={-1} role="status" className="text-sm">
    {missing===results ? "This article is no longer on this page. Check the current results." : <span className="sr-only">Results</span>}
  </p>;
}
