"use client";

export type SyncState = "pending" | "saved" | "offline" | "conflict";

type Props = {
  state: SyncState | "checking" | "unconfirmed" | "browser";
  browserOnly: boolean;
  onRetryRecording: () => void;
  onRetrySync: () => void;
};

export function PracticeSyncStatus({state,browserOnly,onRetryRecording,onRetrySync}:Props) {
  if (state==="unconfirmed") return <div role="alert">
    Could not confirm your receipt. Retry here before changing pairs or leaving. Unrecorded requests will be lost.
    <button type="button" onClick={onRetryRecording}>Retry recording</button>
  </div>;

  const messages = {
    checking: "Checking saved orders…",
    browser: "Database sync is off. New orders stay in this browser. Queued records are retained.",
    pending: "Syncing local database…",
    offline: "Saved in browser. Database sync pending.",
    conflict: "Saved in browser. Database conflict. Related events are on hold.",
    saved: browserOnly
      ? "Sync complete for eligible orders. Earlier records may be browser only."
      : "Local database synced",
  };
  return <small>
    <span role="status">{messages[state]}</span>
    {(state==="offline" || state==="conflict") &&
      <button type="button" onClick={onRetrySync}>Retry sync</button>}
  </small>;
}
