import { notFound } from "next/navigation";
import { SampleRecord } from "@/app/sample-record";
import { readAccess } from "@/lib/server-access";
import { demoPlans } from "@/lib/demo-plans";
import usgold from "@/lib/samples/usgold.json";
import mgc from "@/lib/samples/mgc.json";
import mnq from "@/lib/samples/mnq.json";

const records = new Map<string,object>([["usgold",usgold],["mgc",mgc],["mnq",mnq]]);
type Props = { params:Promise<{symbol:string}> };

export async function generateMetadata({params}:Props) {
  return {title:(await params).symbol.toUpperCase() + " sample record | Trade Analysis"};
}

export default async function EvidenceSource({params}:Props) {
  const {symbol} = await params;
  const data = records.get(symbol);
  const sample = demoPlans.find(plan=>plan.evidence.symbol.toLowerCase()===symbol)?.evidence;
  if (!sample || !data) notFound();
  return <SampleRecord access={await readAccess()} parent={"/charts/"+symbol}
    back={"Back to "+sample.symbol+" paper scenario"} title={sample.name} data={data}
    summary={"Simulated observation at "+sample.observedAt.replace("T"," ").replace("Z"," UTC")+". "+sample.source+"."}
    measures={sample.measures}/>;
}
