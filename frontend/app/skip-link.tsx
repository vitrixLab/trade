"use client";

import type { ReactNode } from "react";

export function SkipLink({target = "main", label = "Skip to content"}:{target?:string;label?:string}) {
  return <JumpLink target={target} className="skip-link">{label}</JumpLink>;
}

export function JumpLink({target,children,className}:{target:string;children:ReactNode;className?:string}) {
  return <a className={className} href={"#"+target} onClick={event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = document.getElementById(target);
    if (!destination) return;
    // A native fragment entry can leave Back with the wrong Next.js route tree.
    event.preventDefault();
    if (destination.tabIndex < 0) destination.tabIndex = -1;
    destination.focus({preventScroll:true});
    destination.scrollIntoView({block:"start"});
  }}>{children}</a>;
}
