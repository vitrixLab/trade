"use client";

import { useSyncExternalStore } from "react";

// One dated marker per edition, shared by the overview and all review pages.
const storagePrefix = "trade-analysis:reviewed:";
const reviewEvent = "trade-analysis-review";
type Marker = { reviewed: boolean; temporary: boolean };
const tabMarkers = new Map<string, Marker>();

// useSyncExternalStore needs stable snapshots between changes.
const marked = { reviewed: true, temporary: false };
const unmarked = { reviewed: false, temporary: false };
const unavailable = { reviewed: false, temporary: true };

function readMarker(edition: string): Marker {
  const key = storagePrefix + edition;
  const temporary = tabMarkers.get(key);
  if (temporary) return temporary;
  try {
    return localStorage.getItem(key) === "1" ? marked : unmarked;
  } catch {
    return unavailable;
  }
}

function subscribe(listener: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== null && !event.key.startsWith(storagePrefix)) return;
    try {
      if (event.storageArea !== window.localStorage) return;
    } catch {
      // Storage access is blocked. Keep this tab's temporary markers.
      return;
    }
    // A newer change in another tab supersedes a failed write in this one.
    if (event.key === null) tabMarkers.clear();
    else tabMarkers.delete(event.key);
    listener();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(reviewEvent, listener);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(reviewEvent, listener);
  };
}

export function setReviewed(edition: string, reviewed: boolean) {
  const key = storagePrefix + edition;
  try {
    if (reviewed) localStorage.setItem(key, "1");
    else localStorage.removeItem(key);
    tabMarkers.delete(key);
  } catch {
    tabMarkers.set(key, { reviewed, temporary: true });
  }
  window.dispatchEvent(new Event(reviewEvent));
}

export function useReviewMarker(edition: string) {
  return useSyncExternalStore(subscribe, () => readMarker(edition), () => null);
}

export function useReviews(records: readonly { edition: string }[]) {
  const snapshot = useSyncExternalStore(
    subscribe,
    () => records
      .filter(({ edition }) => readMarker(edition).reviewed)
      .map(({ edition }) => edition)
      .join("|"),
    () => null,
  );
  return snapshot ? snapshot.split("|") : [];
}
