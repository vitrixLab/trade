import {units} from "../../charts/practice-math";
import {decimal, matches, mirrorEvent, uuid, validFields, validHeader} from "../practice-mirror";

export const runtime = "nodejs";

// The journal keeps private notes in IndexedDB. Reject extra fields before mirroring.
const fields=["journalId","id","positionId","symbol","previousId","at","target","stop"];

function optionalPrice(value:unknown):value is string {
  return value==="" || (typeof value==="string" && decimal.test(value) && /[1-9]/.test(value));
}

function valid(e:unknown): e is Record<string,unknown> & {journalId:string} {
  return validFields(e,fields) && validHeader(e) &&
    matches(e.id,uuid) && matches(e.positionId,uuid) &&
    (e.previousId===null || (matches(e.previousId,uuid) && e.previousId!==e.id)) &&
    optionalPrice(e.target) && optionalPrice(e.stop) &&
    (!e.target || !e.stop || units(e.stop)<units(e.target));
}

export function POST(request:Request) {
  return mirrorEvent(request,"plan",fields,valid);
}
