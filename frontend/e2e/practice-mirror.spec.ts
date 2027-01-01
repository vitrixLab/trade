import {directLoopback} from "../lib/practice-loopback";
import {test,expect} from "@playwright/test";
import {randomUUID} from "node:crypto";
import {POST as receipt} from "../app/api/practice-receipts/route";
import {POST as plan} from "../app/api/practice-plans/route";

// Run the real handlers with a disposable SQLite file. Never use a configured QA database.
test("SQLite pins plan revisions to an open position and respects pending closes",async ({},info)=>{
  const original=process.env.PRACTICE_RECEIPTS_DB;
  process.env.PRACTICE_RECEIPTS_DB=info.outputPath("mirror.sqlite");
  const origin="http://127.0.0.1:3000";
  const journalId=randomUUID(), positionId=randomUUID(), at=Date.now(), symbol="XAUUSD";
  async function post(route:typeof plan,event:object,expected:number) {
    const body=JSON.stringify(event);
    const request=new Request(origin+(route===plan?"/api/practice-plans":"/api/practice-receipts"),{
      method:"POST",headers:{origin,host:"127.0.0.1:3000","Content-Type":"application/json",
        "Content-Length":String(Buffer.byteLength(body))},body
    });
    const response=await route(request);
    expect(response.status).toBe(expected);
    expect(response.headers.get("cache-control")).toContain("no-store");
  }
  const order={journalId,positionId,at,symbol,eventId:randomUUID(),orderId:positionId,
    action:"open",stage:"requested",outcome:"pending",quantity:"1",price:"100",limit:null,
    gross:"0",fee:"0",net:null};
  const first={journalId,positionId,symbol,id:randomUUID(),previousId:null,at,target:"110",stop:"95"};
  const second={...first,id:randomUUID(),previousId:first.id,target:"120"};
  const close={...order,orderId:randomUUID(),eventId:randomUUID(),action:"close"};
  try {
    await post(plan,first,409);
    await post(receipt,order,201);
    await post(receipt,order,200);
    await post(receipt,{...order,price:"102"},409);
    await post(plan,first,409);
    await post(receipt,{...order,eventId:randomUUID(),stage:"completed",outcome:"opened",gross:"10000",fee:"10"},201);
    await post(plan,{...first,notes:"private"},400);
    await post(plan,{...first,stop:"110.00"},400);
    await post(plan,{...first,stop:"110.00000001"},400);
    await post(plan,{...first,journalId:randomUUID()},409);
    await post(plan,{...first,symbol:"BTCUSD"},409);
    await post(plan,second,409);
    await post(plan,first,201);
    await post(plan,{...first,stop:"96"},409);
    await post(receipt,close,201);
    await post(plan,second,409);
    await post(receipt,{...close,eventId:randomUUID(),orderId:randomUUID(),stage:"rejected",outcome:"invalid"},201);
    await post(plan,second,409);
    await post(receipt,{...close,eventId:randomUUID(),stage:"compensated",outcome:"conflict"},201);
    await post(plan,second,201);
    await post(plan,{...second,id:randomUUID()},409);
    const final={...close,eventId:randomUUID(),orderId:randomUUID()};
    await post(receipt,final,201);
    await post(receipt,{...final,eventId:randomUUID(),stage:"completed",outcome:"closed",gross:"10000",fee:"10",net:"-20"},201);
    await post(plan,{...first,id:randomUUID(),previousId:second.id},409);
    await post(plan,first,200);
    await post(plan,second,200);
  } finally {
    if(original===undefined) delete process.env.PRACTICE_RECEIPTS_DB;
    else process.env.PRACTICE_RECEIPTS_DB=original;
  }
});

test("page mirror eligibility rejects nonlocal hosts and proxy overrides",()=>{
  for(const host of ["127.0.0.1:3000","localhost","[::1]:3000"]){
    expect(directLoopback(new Headers({host,"sec-fetch-site":"none"}))).toBe(true);
  }
  const host="localhost:3000";
  for(const override of [
    {host:"192.168.1.10:3000"},{host:"localhost.example.org"},{host:"127.1"},{host:"localhost:65536"},
    {forwarded:"for=127.0.0.1"},{"x-real-ip":"127.0.0.1"},{"x-forwarded-host":"example.org"},
    {"x-forwarded-for":"127.0.0.1, 127.0.0.1"},{"x-forwarded-for":"192.168.1.9"},
    {"x-forwarded-port":"9090"},{"x-forwarded-proto":"ftp"}
  ] as Record<string,string>[]){
    expect(directLoopback(new Headers({host,...override}))).toBe(false);
  }
  expect(directLoopback(new Headers({host}),new URL("http://localhost:9090"))).toBe(false);
});
