import releases from "./publications.json";
import "server-only";
import type { Observation } from "./model";

export const catalog = [
  {id:"us",country:"United States",region:"Americas",institution:"US model bank",asset:"Policy rate",frequency:"Meeting"},
  {id:"uk",country:"United Kingdom",region:"Europe",institution:"UK model bank",asset:"Policy rate",frequency:"Meeting"},
  {id:"ca",country:"Canada",region:"Americas",institution:"Canada model treasury",asset:"2-year yield",frequency:"Monthly"},
];
function point(series:string, month:number, low:number|null, high=low, revision=1):Observation {
  const period = "2025-0"+month+"-10";
  const release = revision === 1 ? period : "2025-04-15";
  return {series,period,low,high,revision,id:[series,period,revision].join("-"),
    published:release+"T12:00:00Z",received:release+"T12:05:00Z"};
}

export const observations = [
  point("us",1,500,525),point("us",2,525,550),point("us",3,525,550),point("us",4,500,525),
  point("uk",1,450),point("uk",2,425),point("uk",3,425),point("uk",4,425),point("uk",4,400,400,2),
  point("ca",1,310),point("ca",2,null),point("ca",3,335),point("ca",4,350),
];

// Only approved fixture metadata is eligible for this isolated library.
const queue = [
  {id:"fomc-20240918",date:"2024-09-18",title:"September decision · A half-point cut",
    summary:"The committee lowered its target range by 50 basis points to 4.75%–5.00%.",
    note:"Both endpoints moved down together. The width of the range stayed at 25 basis points.",
    topic:"Cuts",state:"sample"},
  {id:"fomc-20241107",date:"2024-11-07",title:"November decision · A smaller step",
    summary:"The committee cut the federal funds target range by 25 basis points to 4.50%–4.75%.",
    note:"The November move was half the size of September’s cut. The two decisions together lowered each endpoint by 75 basis points.",
    topic:"Cuts",state:"sample"},
  {id:"fomc-20250129",date:"2025-01-29",title:"January decision · Holding the range",
    summary:"The committee held the federal funds target range at 4.25%–4.50%.",
    note:"An unchanged decision has a measured move of zero basis points. A missing observation would leave the move unknown.",
    topic:"Holds",state:"sample"},
];
const fed = queue.filter(item=>item.state==="sample").map(item=>({
  ...item, author:"Federal Open Market Committee", institution:"Federal Reserve",
  indicator:"Federal funds target range", heading:"Reading the federal funds target range",
  url:"https://www.federalreserve.gov/newsevents/pressreleases/monetary"+item.date.replaceAll("-","")+"a.htm",
}));
const publications = [...fed,...releases.map(item=>({...item,author:item.institution}))];
export const articles = Array.from(new Map(publications.map(item=>[item.id,item])).values())
  .sort((a,b)=>b.date.localeCompare(a.date));
