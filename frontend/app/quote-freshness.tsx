"use client";

import { useEffect, useState } from "react";
import type { Series } from "@/lib/collection";

function minutes(raw: string | undefined, fallback: number) {
  const value = Number(raw);
  return Number.isSafeInteger(value) && value > 0 && value <= 525600 ? value : fallback;
}

// Daily dates are measured from midnight UTC. Allow for weekends and holidays.
const thresholds = {
  XAUUSD: minutes(process.env.NEXT_PUBLIC_XAU_STALE_MINUTES, 15),
  EURUSD: minutes(process.env.NEXT_PUBLIC_EUR_STALE_MINUTES, 96 * 60),
};

export function QuoteFreshness({ row }: { row: Series }) {
  const observed = row.observation?.observedAt;
  const maxAge = row.symbol === "XAUUSD" || row.symbol === "EURUSD" ? thresholds[row.symbol] : null;
  const [now, setNow] = useState<number>();
  useEffect(() => {
    if (!maxAge || observed === undefined) return;
    const update = () => setNow(Date.now());
    update();
    const timer = window.setInterval(update, 30_000);
    return () => window.clearInterval(timer);
  }, [maxAge, observed]);
  if (!maxAge || !row.observation || now === undefined) return null;
  const age = now - Date.parse(observed ?? "");
  const limit = maxAge % 60 ? `${maxAge} min` : `${maxAge / 60} h`;
  const message = !Number.isFinite(age) || age < -300_000 ? "Quote age unknown" :
    age >= maxAge * 60_000 ? `Stale quote · at least ${limit} old` : null;
  return message ? <strong role="status" className="block text-sm text-amber-950 bg-amber-100 rounded px-2 py-1">{message}</strong> : null;
}
