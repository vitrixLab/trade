import s from "./chart.module.css";

// Keep the decorative candles in CSS pixels, even in a wide chart.
const levels=[58,55,61,57,50,44,47,52,49,42,40,36,41,47,44,51,57,53,62,67,63,55,52,46,50,43,37,31,35,40,46,43];

export function PlotLoading({label,line=false}:{label:string;line?:boolean}) {
  return <div className={s.loading} role="status">
    <span>{label}</span>
    {line ? <svg aria-hidden="true" viewBox="0 0 320 100" preserveAspectRatio="none">
      <polyline fill="none" stroke="currentColor" strokeWidth="2" vectorEffect="non-scaling-stroke"
        points={levels.map((y,i)=>[i*320/(levels.length-1),y].join(",")).join(" ")}/>
    </svg> : <div aria-hidden="true" className={s.candles}>
      {[...levels,...levels,...levels].map((y,i)=>
        <i key={i} style={{top:y+"%",height:9+(i*7)%16}}/>)}
    </div>}
  </div>;
}
