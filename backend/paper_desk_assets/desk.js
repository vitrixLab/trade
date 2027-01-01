"use strict";
const el = id => document.getElementById(id);
const usd = n => Number(n).toLocaleString("en-US",{style:"currency",currency:"USD"});
const qty = n => (n/1000).toFixed(3);
const when = t => new Date(t*1000).toLocaleString();
const base = s => s.slice(0,-3);
const pair = s => base(s)+"/USD";
let book, busy=false, ticket;
function node(parent, type, text, cls="") {
  const n=document.createElement(type);
  n.textContent=text; n.className=cls; parent.append(n); return n;
}
function button(parent,label,fn,cls,aria) {
  const b=node(parent,"button",label,cls);
  b.onclick=fn; b.setAttribute("aria-label",aria); return b;
}
function list(id,items,empty,render) {
  const box=el(id); box.replaceChildren();
  if (!items.length) node(box,"p",empty);
  for (const item of items) render(node(box,"div","","item"),item);
}
function paint(data) {
  book=data;
  updateAges();
  el("totals").replaceChildren();
  for(const [name,value] of [["Settled cash",data.cash],["Reserved bids",data.reserved],["Available to bid",data.spendable]]) {
    const box=node(el("totals"),"div",""); node(box,"small",name); node(box,"b",usd(value));
  }
  el("chartTitle").textContent=pair(data.favorite);
  el("counter").textContent="Step "+data.step;
  const values=data.curve, low=Math.min(...values), high=Math.max(...values);
  el("quote").textContent=usd(values.at(-1));
  const svg=el("chart"); svg.replaceChildren();
  svg.setAttribute("aria-label","Simulated bids from "+usd(low)+" to "+usd(high)+", latest "+usd(values.at(-1)));
  const points=values.map((v,i)=>[i*600/(values.length-1),108-(v-low)*98/(high-low||1)].join(",")).join(" ");
  for(const [shape,attrs] of [["polygon",{points:"0,118 "+points+" 600,118",fill:"#e4f6ee"}],
      ["polyline",{points,fill:"none",stroke:"#08745d","stroke-width":3,"stroke-linejoin":"round"}]]) {
    const line=document.createElementNS(svg.namespaceURI,shape);
    for(const [key,val] of Object.entries(attrs)) line.setAttribute(key,val);
    svg.append(line);
    if (shape==="polyline" && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const length=line.getTotalLength();
      line.animate([{strokeDasharray:String(length),strokeDashoffset:length},
                    {strokeDasharray:String(length),strokeDashoffset:0}],{duration:950,easing:"ease-in"});
    }
  }
  list("pairs",data.pairs,"No markets",(row,p)=>{
    row.classList.add("market");
    const name=node(row,"div","");
    const star=button(name,p.symbol===data.favorite?"\u2605":"\u2606",()=>send("favorite",{symbol:p.symbol}),"star","Favorite "+pair(p.symbol));
    star.setAttribute("aria-pressed",String(p.symbol===data.favorite));
    node(name,"b",pair(p.symbol));
    node(name,"small",p.held+" held \u00b7 "+p.available+" free");
    for(const side of ["bid","ask"]) {
      const max=p[side+"Lots"],open=data.orders.some(o=>o.side===side&&o.symbol===p.symbol);
      const label=side==="bid"?"Bid":"Ask";
      const b=button(row,label+" "+usd(p[side]),()=>review(p,side),side,label+" "+pair(p.symbol)+" "+usd(p[side]));
      b.disabled=open||!max;
      node(b,"div",open?"Open":!max?(side==="ask"?"None available":"No budget"):"Max "+qty(max));
    }
  });
  list("orders",data.orders,"No outstanding bids or asks.",(row,o)=>{
    row.classList.add("row");
    const box=node(row,"div","");
    node(box,"b",pair(o.symbol)+" \u00b7 "+o.side+" at "+usd(o.price/100));
    node(box,"small",qty(o.remaining)+" remaining of "+qty(o.lots));
    button(row,"Cancel",()=>send("cancel",{order_id:o.id}),"light","Cancel "+o.side+" "+pair(o.symbol));
  });
  list("events",data.events,"No activity",(row,e)=>{
    const trade=e.kind==="buy"||e.kind==="sell";
    node(row,"b",e.kind.toUpperCase()+" \u00b7 "+qty(Math.abs(e.lots)|| (e.kind==="cancel"?e.remaining:e.original))+" "+base(e.symbol));
    node(row,"small",when(e.at)+(e.price?" \u00b7 "+usd(e.price/100):""));
    if(trade) node(row,"div","Gross "+usd(Math.abs(e.cash+e.fee)/1e8)+" \u00b7 Fee $"+(e.fee/1e8).toFixed(5)+" \u00b7 Net "+usd(e.cash/1e8));
    else if(e.cash) node(row,"div",usd(e.cash));
  });
  el("schedule").textContent=data.due?"Pause hourly":"Start hourly";
  el("due").textContent=data.due?"Next run "+when(data.due)+" \u00b7 "+data.last:"Hourly research is off.";
  list("runs",data.runs,"Run research for a simulated ranking.",(row,r)=>{
    node(row,"b",r.ranked.map(pair).join(" \u2192 ")||r.status);
    node(row,"small",(r.automatic?"Hourly":"Manual")+" \u00b7 "+when(r.at));
  });
}
function review(p,side) {
  ticket={revision:book.revision,symbol:p.symbol,side};
  el("name").textContent=(side==="bid"?"Bid on ":"Ask for ")+pair(p.symbol);
  el("price").textContent="Limit "+usd(p[side])+" \u00b7 Maximum "+qty(p[side+"Lots"])+" "+base(p.symbol);
  const units=el("units");
  units.max=qty(p[side+"Lots"]); units.value=units.max;
  units.min=qty(Math.ceil(1000/Number(p[side])));
  units.oninput=()=>{
    const gross=Number(p[side])*units.valueAsNumber;
    el("estimate").textContent=units.validity.valid?"Fee $"+(gross/1000).toFixed(5)+" \u00b7 "+(side==="bid"?"Reserve ":"Net proceeds ")+usd(gross*(side==="bid"?1.001:.999)):"Check quantity, minimum "+units.min;
  };
  units.oninput(); el("ticket").showModal();
}
async function send(action,extra={}) {
  if(busy || (action && !book)) return;
  busy=true;
  try {
    const r=await fetch(action?"/api/command":"/api/book",action?{method:"POST",headers:{"Content-Type":"application/json","X-Desk":"simulation"},body:JSON.stringify({action,revision:book.revision,...extra})}:{});
    const data=await r.json();
    if(!r.ok) throw Error(data.error||"Reload the desk and try again.");
    paint(data);
    el("notice").textContent=({place:"Paper order reserved.",cancel:"Order cancelled. Remaining reservation released.",step:"Market advanced. Check wallet activity for fills.",research:"Research recorded.",start:"Hourly research enabled.",pause:"Hourly research paused.",favorite:"Favorite saved."})[action]||"Saved wallet loaded.";
  } catch(e) {el("notice").textContent=e.message;}
  finally {busy=false;}
}
el("step").onclick=()=>send("step");
el("run").onclick=()=>send("research");
el("schedule").onclick=()=>send(book?.due?"pause":"start");
el("back").onclick=()=>el("ticket").close();
el("form").onsubmit=e=>{e.preventDefault();el("ticket").close();send("place",{...ticket,lots:Math.round(el("units").valueAsNumber*1000)});};
send();
setInterval(()=>{if(book?.due && book.due*1000<=Date.now() && !el("ticket").open)send();},10000);

// This panel never writes to the paper book. Only the button requests quotes.
const quoteRefresh = el("quoteRefresh");
const quoteStatus = el("quoteStatus");
const quoteCards = el("quoteCards");
const snapshotPrices = new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 8
});
let snapshot, refreshing = false, refreshError = "";

function updateAges() {
  if (!snapshot) return;
  const now = Math.floor(Date.now() / 1000);
  const walletChanged = snapshot.revision !== book?.revision;
  let stale = false;
  for (const time of quoteCards.querySelectorAll("time")) {
    const age = now - Number(time.dataset.at);
    const expired = age >= 30 || age < 0;
    stale ||= expired;
    const label = age < 0 ? "Check clock" : age < 60 ? age + "s ago" : Math.floor(age / 60) + "m ago";
    time.textContent = expired ? "Stale · " + label : label;
    time.classList.toggle("warning", expired);
    for (const size of time.closest("article").querySelectorAll(".walletSize")) {
      if (expired || walletChanged) size.remove();
    }
  }
  if (refreshing) return;
  const status = [
    refreshError ? refreshError + " Showing the previous snapshot." : "",
    snapshot.source + " · " + when(snapshot.as_of),
    stale ? "Stale quotes. Refresh for new prices." : "",
    walletChanged ? snapshot.revision > book?.revision
      ? "Wallet changed in another tab. Reload the desk before requesting sizes."
      : "Paper wallet or market changed. Refresh to see current sizes." : ""
  ].filter(Boolean).join(" ");
  if (quoteStatus.textContent !== status) quoteStatus.textContent = status;
  quoteStatus.classList.toggle("warning", Boolean(refreshError || stale || walletChanged));
  el("quoteGuide").hidden = !quoteCards.querySelector(".walletSize");
}

function showSnapshot(data) {
  if (typeof data.source !== "string" || !data.source.trim() || !Number.isSafeInteger(data.as_of)
      || !Number.isSafeInteger(data.revision) || !Array.isArray(data.quotes) || data.quotes.length !== 3) throw Error();
  const cards = document.createDocumentFragment();
  const seen = new Set();
  for (const q of data.quotes) {
    const decimals = [q.bid, q.ask, q.spread_bps, q.bid_units, q.ask_units];
    if (!["BTCUSD", "ETHUSD", "SOLUSD"].includes(q.symbol) || seen.has(q.symbol)
        || !Number.isSafeInteger(q.at) || q.at <= 0
        || decimals.some(n => typeof n !== "string" || !/^\d+(\.\d+)?$/.test(n) || !Number.isFinite(Number(n)))
        || !(Number(q.ask) > Number(q.bid) && Number(q.bid) > 0)) throw Error();
    seen.add(q.symbol);
    const card = node(cards, "article", "");
    const head = node(card, "div", "", "row");
    node(head, "h3", pair(q.symbol));
    const age = node(head, "time", "");
    age.dataset.at = q.at;
    age.dateTime = new Date(q.at * 1000).toISOString();
    age.title = when(q.at);
    const fields = node(card, "dl", "");
    for (const [label, value] of [
      ["Bid", snapshotPrices.format(q.bid)], ["Ask", snapshotPrices.format(q.ask)],
      ["Max buy", q.bid_units + " " + base(q.symbol)], ["Max sell", q.ask_units + " " + base(q.symbol)]
    ]) {
      const field = node(fields, "div", "", label.startsWith("Max") ? "walletSize" : "");
      node(field, "dt", label);
      node(field, "dd", value);
    }
    node(card, "small", "Spread " + q.spread_bps + " basis points");
  }
  quoteCards.replaceChildren(cards);
  el("quoteGuide").hidden = false;
  snapshot = data;
}

quoteRefresh.onclick = async () => {
  if (refreshing) return;
  refreshing = true;
  quoteRefresh.setAttribute("aria-disabled", "true");
  quoteCards.setAttribute("aria-busy", "true");
  quoteStatus.classList.remove("warning");
  quoteStatus.textContent = "Checking market quotes…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  refreshError = "";
  try {
    if (!["http://127.0.0.1:18791", "http://127.0.0.1:3000"].includes(location.origin)) throw Error();
    const response = await fetch("/api/quotes", {
      headers: {"X-Desk": "simulation"}, cache: "no-store", redirect: "error", signal: controller.signal
    });
    if (response.status === 429) refreshError = "Wait a few seconds before refreshing.";
    if (!response.ok) throw Error();
    showSnapshot(await response.json());
  } catch {
    refreshError ||= "Market quotes unavailable. Try again.";
    quoteStatus.textContent = refreshError;
    quoteStatus.classList.add("warning");
  } finally {
    clearTimeout(timeout);
    refreshing = false;
    quoteRefresh.removeAttribute("aria-disabled");
    quoteCards.removeAttribute("aria-busy");
    quoteRefresh.textContent = snapshot ? "Refresh quotes" : "Retry quotes";
    updateAges();
  }
};
setInterval(updateAges, 1000);
