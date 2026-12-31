"use client";
import Link from "next/link";
import { Skeleton } from "../../ui-skeleton";

import { openRecovery } from "./recovery";
import { useEffect, useState, type FormEvent } from "react";

const endpoint = "/api/v1/auth/blog/submissions";
type Submission = {title:string; status:string; submitted_at:number};

export function Editor() {
  const [draft,setDraft] = useState({title:"",body:""});
  const [recovery,setRecovery] = useState<Awaited<ReturnType<typeof openRecovery>>>();
  const [hint,setHint] = useState("Recovery unavailable. Copy your draft before leaving.");
  const [posts,setPosts] = useState<Submission[]>();
  const [checking,setChecking] = useState(true);
  const [message,setMessage] = useState("Checking membership…");
  const [busy,setBusy] = useState(false);

  useEffect(()=>{
    if (!recovery) return;
    const timer = setTimeout(()=>{
      recovery.discard();
      setHint("Recovery expired. Copy your draft before leaving.");
    },Math.max(0,recovery.until-Date.now()));
    return ()=>clearTimeout(timer);
  },[recovery]);

  useEffect(()=>{
    const controller = new AbortController();
    fetch(endpoint,{cache:"no-store",signal:controller.signal}).then(async response=>{
      if (response.status===403) return setMessage("Your account needs an active publishing membership. Ask your beta organizer about publishing access.");
      if (!response.ok) throw Error();
      const rows = await response.json();
      if (!Array.isArray(rows)) throw Error();
      const vault = await openRecovery(controller.signal).catch(()=>undefined);
      if (controller.signal.aborted) return;
      setRecovery(vault);
      if (vault?.draft) setDraft(vault.draft);
      if (vault) setHint(vault.draft ? "Draft restored in this tab." : "This tab can recover drafts for up to one hour.");
      setPosts(rows);
      setMessage("");
    }).catch(()=>{if (!controller.signal.aborted) setMessage("Submissions are unavailable. Try again later.");})
      .finally(()=>{if (!controller.signal.aborted) setChecking(false);});
    return ()=>controller.abort();
  },[]);

  function clearDraft(note:string) {
    recovery?.discard();
    setDraft({title:"",body:""});
    setHint(note);
  }

  function change(value:typeof draft) {
    setDraft(value);
    if (!recovery) return;
    setHint("Saving draft in this tab...");
    void recovery.save(value)
      .then(saved=>{if (saved) setHint("Saved in this tab until " + new Date(recovery.until).toLocaleTimeString());})
      .catch(()=>setHint("Recovery unavailable. Copy your draft before leaving."));
  }

  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const title = String(data.get("title")).trim();
    const body = String(data.get("body")).trim();
    if (!title || body.length<20) {
      const field = form.elements.namedItem(!title ? "title" : "body");
      if (field instanceof HTMLElement) field.focus();
      return setMessage(!title ? "Enter a title." : "Enter at least 20 characters of article text.");
    }
    setBusy(true);
    setMessage("Submitting…");
    try {
      const response = await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({title,body})});
      if (response.status===401 || response.status===403) return setMessage("Check your session and membership. Your text is still here.");
      if (response.status!==201) throw Error();
      setPosts(previous=>[{title,status:"pending",submitted_at:Math.floor(Date.now()/1000)},...(previous ?? [])].slice(0,20));
      clearDraft("Draft cleared.");
      setMessage("Submitted for editorial review.");
    } catch { setMessage("Could not confirm submission. Copy your text and check your recent posts before retrying."); }
    finally { setBusy(false); }
  }

  return <>
    {!checking && !posts && <Link href="/blog/community" className="inline-flex min-h-11 items-center underline">Read member posts</Link>}
    {posts && <form className="grid min-w-0 grid-cols-1 gap-4" onSubmit={submit}>
      <p>Do not include private account information. Your text goes to the editorial team. If approved, your title and article will be public under the byline Community contributor.</p>
      <label>Title<input readOnly={busy} aria-describedby="title-limit" required maxLength={160} className="mt-1 block w-full rounded-lg border p-3" name="title" value={draft.title} onChange={event=>change({...draft,title:event.target.value})}/></label>
      <p id="title-limit" className="text-sm">Up to 160 characters.</p>
      <label>Article<textarea readOnly={busy} aria-describedby="body-limit" required minLength={20} maxLength={12000} name="body" value={draft.body} onChange={event=>change({...draft,body:event.target.value})} rows={12}
        className="mt-1 block w-full rounded-lg border p-3"/></label>
      <p id="body-limit" className="text-sm">20 to 12,000 characters.</p>
      <p className="text-sm">{hint}</p>
      <button type="button" disabled={busy} onClick={()=>clearDraft("Draft discarded.")}>Discard draft</button>
      <button aria-disabled={busy} aria-busy={busy} aria-label="Submit for review" className="primary-action">{busy ? "Submitting..." : "Submit for review"}</button>
    </form>}
    <p role="status" className="my-3">{message}</p>
    {checking && <div aria-busy="true"><Skeleton width="50%" height={20}/></div>}
    {posts && posts.length>0 && <><h2 className="font-semibold">Recent submissions</h2>
      <ul>{posts.map((post,i)=><li key={i} className="border-t py-3">{post.title} · {post.status} · {new Date(post.submitted_at*1000).toISOString().slice(0,10)}</li>)}</ul></>}
  </>;
}
