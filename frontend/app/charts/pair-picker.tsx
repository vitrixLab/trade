"use client";

import {ChartCandlestick} from "lucide-react";
import {useState} from "react";
import {chartPairs} from "@/lib/chart-data";

export function PairPicker({symbol}:{symbol:string}) {
  const [selected,setSelected]=useState(symbol);
  return <form onSubmit={event=>{
    if (selected===symbol) event.preventDefault();
  }} action="/charts" className="space-y-2" aria-label="Chart selection">
    <label htmlFor="pair" className="block text-sm font-semibold">Market pair</label>
    <div className="flex gap-2">
      <select id="pair" name="pair" value={selected} onChange={event=>setSelected(event.target.value)}
        className="min-h-11 min-w-0 flex-1 rounded-xl border border-[var(--line)] bg-white px-2">
        {chartPairs.map(item => <option hidden={item.symbol===symbol} disabled={item.symbol===symbol} key={item.symbol} value={item.symbol}>{item.label}</option>)}
      </select>
      <button type="submit" disabled={selected===symbol} className="disabled:opacity-60 disabled:cursor-not-allowed rounded-xl bg-[var(--green)] px-4 text-white"><ChartCandlestick size={16} aria-hidden="true"/>Show chart</button>
    </div>
  </form>;
}
