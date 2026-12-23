// Rate levels are integer basis points. A null value is an explicit gap.
export type Observation = {
  id: string; series: string; period: string; published: string; received: string;
  low: number | null; high: number | null; revision: number;
};

export function asOf(rows: Observation[], cutoff: string) {
  const latest = new Map<string,Observation>();
  for (const row of rows) {
    if (row.published > cutoff || row.received > cutoff) continue;
    const key = row.series + "/" + row.period;
    if ((latest.get(key)?.revision ?? -1) < row.revision) latest.set(key,row);
  }
  return [...latest.values()].sort((a,b)=>b.period.localeCompare(a.period));
}

export function difference(a?:number|null,b?:number|null) {
  return a == null || b == null ? null : a-b;
}
export function bp(value:number|null) {
  return value == null ? "Unknown" : (value > 0 ? "+" : "") + value + " bp";
}
export function rate(value:number|null) {
  return value == null ? "Unknown" : (value/100).toFixed(2)+"%";
}
export function level(row:Observation) {
  return row.high === row.low ? rate(row.low) : rate(row.low)+" – "+rate(row.high);
}
