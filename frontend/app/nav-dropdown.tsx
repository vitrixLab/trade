"use client";

import { ChevronDown } from "lucide-react";
import { createContext, useContext, type ReactNode, useEffect, useRef, useState } from "react";
import styles from "./media-menu.module.css";

const MenuContext = createContext<{
  active:string | null;
  select:(id:string | null)=>void;
}>({active:null, select:()=>{} });

export function WorkspaceNav({children,className}:{children:ReactNode;className:string}) {
  const [active,select] = useState<string|null>(null);
  return <MenuContext.Provider value={{active,select}}>
    <nav className={className} aria-label="Workspace">{children}</nav>
  </MenuContext.Provider>;
}

export function Dropdown({id,label,current,children}:{
  id:string; label:string; current:boolean; children:ReactNode
}) {
  const {active,select} = useContext(MenuContext);
  const open = active === id;
  const pinned = useRef(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const cancel = ()=>window.clearTimeout(timer.current);
  useEffect(()=>{
    if (!open) return;
    function dismiss(event:PointerEvent) {
      if (!root.current?.contains(event.target as Node)) select(null);
    }
    function escape(event:KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
      select(null);
    }
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("keydown",escape);
    return ()=>{
      pinned.current = false;
      cancel();
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("keydown",escape);
    };
  },[open,select]);
  return <div ref={root} className={styles.menu}
    onFocusCapture={cancel}
    onPointerEnter={event=>{
      cancel();
      // Hover must not unmount a sibling menu link that still has keyboard focus.
      if (active && active !== id && document.getElementById(active)?.contains(document.activeElement)) return;
      if (event.pointerType==="mouse") select(id);
    }}
    onPointerLeave={event=>{
      if (open && event.pointerType==="mouse" && !root.current?.contains(document.activeElement)) {
        timer.current = window.setTimeout(()=>select(null),300);
      }
    }}
    onBlur={event=>{if (open && !event.currentTarget.contains(event.relatedTarget)) select(null);}}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id}
      data-active={current}
      onClick={event=>{
        cancel();
        pinned.current = !open || (!pinned.current && event.detail > 0);
        select(pinned.current ? id : null);
      }}>
      {label} <ChevronDown size={16} aria-hidden="true"/>
    </button>
    <div id={id} hidden={!open} className={styles.panel}
      onClick={event=>{if ((event.target as Element).closest("a")) select(null);}}>
      {open && children}
    </div>
  </div>;
}
