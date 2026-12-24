"use client";

import { useState, useSyncExternalStore } from "react";
import { ThumbsUp, MessageCircle, Link2, Send, Trash2 } from "lucide-react";
import s from "./paper-result.module.css";

const subscribe = () => () => {};

type Reactions = { liked: boolean; comments: string[] };

export function PostActions({ id, gold = false }: { id: string; gold?: boolean }) {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return ready ? <Feedback id={id} gold={gold}/> : null;
}

function Feedback({ id, gold }: { id: string; gold: boolean }) {
  const key = "trade:paper-feedback:" + id;
  const [activity, setActivity] = useState<Reactions>(() => {
    try {
      const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
      if (typeof value?.liked === "boolean" && Array.isArray(value.comments) &&
        value.comments.every((text: unknown) => typeof text === "string")) return value;
    } catch { /* Storage may be blocked. */ }
    return { liked: false, comments: [] };
  });
  const [open, setOpen] = useState(activity.comments.length > 0);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState("");
  function update(next: Reactions) {
    setActivity(next);
    try {
      sessionStorage.setItem(key, JSON.stringify(next));
      setMessage("Only visible in this tab.");
    } catch { setMessage("Available until you close this analysis."); }
  }
  async function copy() {
    const url = location.origin + (gold ? "/evidence/usgold" : "/research");
    try {
      await navigator.clipboard.writeText(url);
      setMessage(gold ? "Evidence link copied." : "Journal link copied. This result stays private.");
    } catch { setMessage((gold ? "Evidence" : "Journal") + " link · " + url); }
  }
  return <footer className={s.feedback}>
    <div className={s.actions}>
      <button aria-pressed={activity.liked} onClick={() => update({...activity, liked: !activity.liked})}>
        <ThumbsUp fill={activity.liked ? "currentColor" : "none"}/>{activity.liked ? "Liked" : "Like"}
      </button>
      <button aria-expanded={open} onClick={() => setOpen(!open)}><MessageCircle/>Comment{activity.comments.length ? " (" + activity.comments.length + ")" : ""}</button>
      <button onClick={copy} title={gold ? "Copy evidence link" : "Copy journal link"}><Link2/>Copy link</button>
    </div>
    <div role="status">{message}</div>
    {open && <div className={s.thread}>
      {activity.comments.map((comment, index) => <div key={index}>
        <p><b>You</b><br/>{comment}</p>
        <button aria-label={"Delete comment " + (index+1)} onClick={() => update({...activity,
          comments: activity.comments.filter((_, i) => i !== index)})}><Trash2/></button>
      </div>)}
      <form onSubmit={event => {
        event.preventDefault();
        if (!draft.trim()) return;
        update({...activity, comments: [...activity.comments, draft.trim()]});
        setDraft("");
      }}>
        <input aria-label="Private comment" placeholder="Comment in this tab…" maxLength={500}
          value={draft} onChange={event => setDraft(event.target.value)}/>
        <button aria-label="Add comment" disabled={!draft.trim()}><Send/></button>
      </form>
    </div>}
  </footer>;
}
