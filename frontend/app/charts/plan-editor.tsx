import {useId,useLayoutEffect,useRef,useState} from "react";
import {Check,CornerDownRight,PencilLine} from "lucide-react";
import type {Plan} from "./order-journal";
import {units} from "./practice-math";
import s from "./plan-editor.module.css";

type Draft=Pick<Plan,"target"|"stop"|"notes"|"previousId">;
type Props={
  plans:Plan[];
  positionId:string;
  symbol:string;
  disabled:boolean;
  onEdit:(value:boolean)=>void;
  onUse:(plan:Plan)=>void;
  targetApplied:boolean;
  save:(plan:Plan)=>Promise<void>;
};

function Values({plan}:{plan:Plan}) {
  return <>
    {plan.target && <p>Target <strong>${plan.target}</strong></p>}
    {plan.stop && <p>Stop <strong>${plan.stop}</strong></p>}
    {plan.notes && <p className={s.notes}>{plan.notes}</p>}
    {!plan.target && !plan.stop && !plan.notes && <p>Plan cleared</p>}
  </>;
}

export function PlanHistory({plans}:{plans:Plan[]}) {
  if(!plans.length) return null;
  return <details className={s.history}>
    <summary>Plan history ({plans.length})</summary>
    {plans.map((plan,index)=>{
      const stamp=new Date(plan.at).toISOString();
      return <div key={plan.id} className={"trade-scallops "+s.version}>
        <strong>Version {plans.length-index}</strong>
        <time dateTime={stamp}>{stamp.slice(0,19).replace("T"," ")} UTC</time>
        <Values plan={plan}/>
      </div>;
    })}
  </details>;
}

export function PlanEditor({plans,positionId,symbol,disabled,onUse,targetApplied,save,onEdit}:Props) {
  const latest=plans[0];
  const [draft,setDraft]=useState<Draft|null>(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const edit=useRef<HTMLButtonElement>(null);
  const target=useRef<HTMLInputElement>(null);
  const stop=useRef<HTMLInputElement>(null);
  const lock=useRef(false);
  const request=useRef<Plan|null>(null);
  const errorId=useId();
  const editing=draft!==null;
  const restoreFocus=useRef(false);
  useLayoutEffect(()=>{
    if(editing) target.current?.focus();
    else if(restoreFocus.current) {
      edit.current?.focus();
      restoreFocus.current=false;
    }
  },[editing]);

  function begin() {
    onEdit(true);
    setNotice("");
    setDraft({previousId:latest?.id??null,target:latest?.target??"",stop:latest?.stop??"",notes:latest?.notes??""});
  }

  function finish() {
    onEdit(false);
    request.current=null;
    setDraft(null);
    setError("");
    restoreFocus.current=true;
  }

  function change(field:"target"|"stop"|"notes",value:string) {
    if(!draft || lock.current) return;
    request.current=null;
    setError("");
    setDraft({...draft,[field]:value});
  }

  async function commit() {
    if(!draft || disabled || lock.current) return;
    const values={target:draft.target.trim(),stop:draft.stop.trim(),notes:draft.notes.trim()};
    for(const field of ["target","stop"] as const) {
      if(values[field] && units(values[field])===BigInt(0)) {
        setError("Enter a positive "+field+" price with up to 8 decimal places, or leave it blank.");
        (field==="target"?target:stop).current?.focus();
        return;
      }
    }
    if(values.target && values.stop && units(values.stop)>=units(values.target)) {
      setError("Set the stop below your target for this long position.");
      stop.current?.focus();
      return;
    }
    if(!latest && !values.target && !values.stop && !values.notes) {
      setError("Add a price or note before saving.");
      target.current?.focus();
      return;
    }
    if(draft.previousId===(latest?.id??null) && latest &&
       values.target===latest.target && values.stop===latest.stop && values.notes===latest.notes) {
      setNotice("No changes to save.");
      finish();
      return;
    }
    lock.current=true;
    setBusy(true);
    setError("");
    try {
      // A retry of the same draft keeps its operation ID and original parent revision.
      request.current??={...values,id:crypto.randomUUID(),at:Date.now(),previousId:draft.previousId,positionId,symbol};
      await save(request.current);
      setNotice("Plan saved. Your position is still open.");
      finish();
    } catch(cause) {
      setError(cause instanceof Error?cause.message:"Could not save the plan. Please retry.");
    } finally {
      lock.current=false;
      setBusy(false);
    }
  }

  return <section aria-label="Exit plan" className={"trade-scallops "+s.plan}>
    <strong>Exit plan</strong>
    <small>For reference only. You close the trade manually.</small>
    {draft ? <form className={s.fields} aria-busy={busy} onSubmit={event=>{
      event.preventDefault();
      void commit();
    }} onKeyDown={event=>{
      if(event.nativeEvent.isComposing) return;
      if(event.key==="Escape" && !lock.current) {
        event.preventDefault();
        finish();
      }
    }}>
      <small>Optional. Notes stay in this browser and may be visible to others using it.</small>
      {(["target","stop"] as const).map(field=><label key={field}>
        {field==="target"?"Target":"Stop"} price (USD)
        <input ref={field==="target"?target:stop} inputMode="decimal" maxLength={18} value={draft[field]}
          disabled={busy || disabled} aria-describedby={error?errorId:undefined}
          onChange={event=>change(field,event.target.value)}/>
      </label>)}
      <label>Notes
        <textarea rows={3} maxLength={300} disabled={busy || disabled}
          value={draft.notes} onChange={event=>change("notes",event.target.value)}/>
      </label>
      <small>{draft.notes.length} / 300 characters</small>
      {error && <p id={errorId} role="alert">{error}</p>}
      <button type="submit" className={s.save} disabled={busy || disabled}>
        <Check size={16} aria-hidden="true"/>{busy?"Saving…":"Save plan"}
      </button>
      <button type="button" disabled={busy} onClick={finish}>Cancel</button>
    </form> : <>
      {latest && <Values plan={latest}/>}
      <button type="button" ref={edit} disabled={disabled} onClick={begin}>
        <PencilLine size={16} aria-hidden="true"/>Edit plan
      </button>
      {latest?.target && <button type="button" disabled={disabled} onClick={()=>{
        setNotice("");
        onUse(latest);
      }}><CornerDownRight size={16} aria-hidden="true"/>Use target</button>}
    </>}
    <p role="status">{targetApplied && !draft?"Target copied to exit price. Review it before closing.":notice}</p>
    <PlanHistory plans={plans}/>
  </section>;
}
