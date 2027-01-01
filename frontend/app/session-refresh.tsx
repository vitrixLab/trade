"use client";

import { clearMarketMemos } from "./market-memos";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

let accountChannel: BroadcastChannel | null = null;

export function notifyAccessChange() {
  clearMarketMemos();
  accountChannel?.postMessage("updated");
}

export function SessionRefresh({ validFor }: { validFor?: number }) {
  const router = useRouter();
  useEffect(() => {
    // Purge legacy plaintext reports without touching the current encrypted session.
    clearMarketMemos(null);
    const refresh = () => {
      // Only the public demo can keep its mounted inputs through an account change.
      if (window.location.pathname === "/workspace") router.refresh();
      else window.location.reload();
    };
    const channel = typeof BroadcastChannel === "undefined" ? null : new BroadcastChannel("trade-account");
    accountChannel = channel;
    if (channel) channel.onmessage = () => { clearMarketMemos(); refresh(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("pageshow", restore);
    const timer = validFor === undefined ? undefined : window.setTimeout(() => { clearMarketMemos(); refresh(); }, validFor);
    return () => { channel?.close(); accountChannel = null; clearTimeout(timer); window.removeEventListener("pageshow", restore); };
  }, [router, validFor]);
  return null;
}
