"use client";

import Link from "next/link";
import { ChartCandlestick, FlaskConical, Newspaper, Braces, BookOpen } from "lucide-react";
import { Dropdown } from "./nav-dropdown";
import styles from "./media-menu.module.css";

const researchLinks = [
  ["/research", "Research overview", BookOpen],
  ["/market/collection", "Market feed", Newspaper],
  ["/charts", "Pair charts", ChartCandlestick],
  ["/charts/usgold", "USGOLD paper scenario", FlaskConical],
  ["/api-tester", "API Tester", Braces],
] as const;

export function ResearchMenu({current}:{current:string}) {
  return <Dropdown id="research-panel" label="AI research"
    current={researchLinks.some(([path])=>current===path) || current.startsWith("/charts/") || current.startsWith("/market/")}>
    {["Markets","Research tools"].map((heading,index)=>
      <section key={heading} aria-label={heading}>
        <h2 className={styles.category}>{heading}</h2>
        {researchLinks.slice(index ? 3 : 0,index ? undefined : 3).map(([href,title,Icon])=>
          <Link key={href} href={href} aria-current={current===href?"page":undefined}>
            <Icon size={18} aria-hidden="true"/><strong>{title}</strong>
          </Link>)}
      </section>)}
  </Dropdown>;
}
