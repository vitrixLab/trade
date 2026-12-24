import s from "./chart-loading.module.css";

export function Activity({label}:{label:string}) {
  return <span className={s.activity}>
    <i aria-hidden="true"/>{label}
  </span>;
}

type Shape = "bars" | "table" | "line" | "candles";

export function ChartLoading({shape="bars",label,className=""}:{
  shape?:Shape; label?:string; className?:string;
}) {
  const table=shape==="table";
  return <div className={s.placeholder+" "+className} role="status">
    {shape==="line" || shape==="candles" ?
      <svg className={s.trace} aria-hidden="true" viewBox="0 0 320 140" preserveAspectRatio="none"
        stroke="#dedff9" strokeLinecap="round">
        {shape==="line" ? <path d="M6 98 L48 65 L87 79 L137 42 L195 71 L236 53 L268 65 L314 19"
          fill="none" strokeWidth="6"/> :
          [95,84,63,74,83,66,48,59,47,33,49,32].map((y,i)=>
            <g key={i} style={{animationDelay:i*75+"ms"}} transform={`translate(${14+i*26} ${y})`}>
              <path d="M0 -24 V24" strokeWidth="2"/>
              <rect x="-7" y="-13" width="14" height="26" rx="3" fill="#e8e8fc"/>
            </g>)}
      </svg> :
      <div aria-hidden="true" className={table?s.lines:s.bars}>
        {[45,70,58,93,72,36,65,82].map((h,i)=><span key={h} style={{height:table?undefined:h+"%",animationDelay:i*120+"ms"}}/>)}
      </div>}
    <Activity label={label ?? (table?"Preparing table":"Preparing chart")}/>
  </div>;
}

// The data is already available. Keep this visual transition out of live regions.
export function ChartReveal({children,shape="bars"}:{children:React.ReactNode;shape?:Shape}) {
  return <div className={s.reveal}>
    {children}
    <div aria-hidden="true" className={s.curtain}>
      <ChartLoading shape={shape} label="Drawing chart"/>
    </div>
  </div>;
}
