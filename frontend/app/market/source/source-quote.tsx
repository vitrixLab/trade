"use client";

import type { Series } from "@/lib/collection";
import { movementFor, Quote } from "../collection/quote";
import feed from "../collection/feed.module.css";

export function SourceQuote({row}:{row:Series}) {
  return <div className={`${feed.card} trade-scallops my-4 py-5`} data-movement={movementFor(row)}>
    <Quote row={row}/>
  </div>;
}
