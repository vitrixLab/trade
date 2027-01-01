import {ModeIcon} from "./mode-icon";
import s from "./paper.module.css";

export const modes={buy:"Buy",bid:"Bid",ask:"Ask",bot:"Bot"};
export type Mode=keyof typeof modes;
const amount={required:true,inputMode:"decimal",pattern:"(0|[1-9][0-9]{0,8})([.][0-9]{1,8})?",placeholder:"0.00"} as const;

export function OrderFields({mode,setMode}:{mode:Mode;setMode:(value:Mode)=>void}) {
  return <>
    <div className={s.actions}>{(Object.keys(modes) as Mode[]).map(action=>
      <button key={action} type="button" aria-pressed={mode===action} onClick={()=>setMode(action)}><ModeIcon label={modes[action]}/>{modes[action]}</button>)}</div>
    {mode==="bid" && <p>Simulate buying at the example price if it is at or below your bid limit.</p>}
    {mode==="ask" && <p>Simulate selling at the example price if it is at or above your ask limit. The fee reduces your proceeds.</p>}
    {mode==="bot" && <p>Draft only. No monitoring or execution.</p>}
    <label>Quantity<input {...amount} name="quantity"/></label>
    <label>Example price (USD)<input {...amount} name="price"/></label>
    {mode!=="buy" && <label>{mode==="bot"?"Bot threshold":mode==="ask"?"Ask limit":"Bid limit"} (USD)<input {...amount} name="limit"/></label>}
  </>;
}
